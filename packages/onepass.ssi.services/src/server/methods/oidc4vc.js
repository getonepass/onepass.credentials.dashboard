import qrcode from "qrcode"
import SimpleSchema from 'simpl-schema'
import { privateDecrypt } from "crypto"
import fs from "node:fs"

const fetch = require("node-fetch")

Meteor.methods({
  async createVCOffer(formToSchema, orgId, targetId, credentialId, offerId, pinCode, payload, issuerProfileSlug) {
    check(orgId, String)
    check(targetId, String)
    check(credentialId, String)
    check(offerId, String)
    check(pinCode, String)
    check(payload, Object)
    check(issuerProfileSlug, String)

    const org = Organizations.findOne({_id: new Mongo.ObjectID(orgId)})
    const targetOrg = targetId ? Organizations.findOne({_id: new Mongo.ObjectID(targetId)}) : false
    const credential = Schemas.findOne({_id: new Mongo.ObjectID(credentialId)})
    const offer = OIDCVCOffers.findOne({_id: new Mongo.ObjectID(offerId)})
    if (!org || !credential || !credential?.credential_settings?.base_schema_url || !credential?.credential_settings?.issuer_credential_id || !credential?.credential_settings?.data_injection_object_name) {
      return false
    }

    if (!((offer && offer.userPin === pinCode) || Roles.userIsInRole(Meteor.userId(), ["admin"], `organization-${org._id._str}`))) {
      return false
    }

    // Primeiro, montar o obxecto da credencial utilizando o schema para validar o contido
    // Recupearmos o JSON base dende a URL  da config da credencial
    try {
      const options = {
        method: "GET",
        headers: {
          "Content-Type": "application/json"
        }
      }
      const response = await fetch(credential.credential_settings.base_schema_url, options)
      const credentialBaseSchema = await response.json()
      if (credentialBaseSchema) {
        // Preparamos o SimpleSchema para verificar os datos
        const schemaObject = new SimpleSchema(formToSchema(credential.fields, { isCredential: true }))
        // Validamos os datos
        schemaObject.validate(payload)
        // Montamos o obxecto da credencial
        // Recupeamos o DID e keys do issuer
        let secretData = null
        const privateKey = fs.readFileSync(process.cwd() + "/assets/app/pem/private.pem")
        let issuerProfile = null
        for (const profile of org?.services?.credentials_dashboard?.profiles) {
          if (profile.slug === issuerProfileSlug) {
            issuerProfile = profile
          }
        }

        if (issuerProfile && issuerProfile?.secrets?.length > 0) {
          let decryptedJSON = ""
          for (const partialSecret of issuerProfile.secrets) {
            decryptedJSON += privateDecrypt(privateKey, Buffer.from(partialSecret, "base64"))
          }
          secretData = JSON.parse(decryptedJSON)
        }
        const issuerData = {
          did: secretData?.did,
          public: secretData?.keys?.ES256?.publicKeyJwk,
          private: secretData?.keys?.ES256?.privateKeyJwk
        }
        if (issuerData?.did && issuerData?.private && issuerData?.public) {
          const getInjectionNameForPayload = function(crd, payloadFieldName) {
            for (const field of crd.fields) {
              if (field.internal_name === payloadFieldName && field.mapping) {
                return field.mapping
              }
            }
            return crd.credential_settings.data_injection_object_name
          }
          let body = {
            issuerKey: {
              type: "jwk",
              jwk: issuerData.private
            },
            issuerDid: issuerData.did,
            credentialConfigurationId: credential.credential_settings.issuer_credential_id,
            credentialData: credential.credential_settings.additional_static_data_json
              ? JSON.parse(credential.credential_settings.additional_static_data_json)
              : {}
          }
          for (const field in payload) {
            const injectionFieldName = getInjectionNameForPayload(credential, field)
            if (injectionFieldName === "/") {
              // Special case if the field needs to be injected in the root of the credential object
              body.credentialData[field] = payload[field]
            } else {
              if (!body.credentialData[injectionFieldName]) {
                body.credentialData[injectionFieldName] = { }
              }
              body.credentialData[injectionFieldName][field] = payload[field]
            }
          }
          // body.credentialData[credential.credential_settings.data_injection_object_name] = payload
          body.credentialData.issuer = {
            type: ["Profile"],
            name: org.profile?.name,
            image: org.profile?.logo,
            url: org.profile?.website
          }
          // Mapeamos coas funcións de walt.id
          let mapping = {
            id: "<uuid>",
            //issuer: "<issuerDid>",
            issuer: {
              id: "<issuerDid>"
            },
            issuanceDate: "<timestamp-ebsi>",
            validFrom: "<timestamp-ebsi>",
            issued: "<timestamp-ebsi>",
            validUntil: "<timestamp-in:365d>",
            expirationDate: "<timestamp-in:365d>",
            credentialSubject: {
              id: "<subjectDid>"
            }
          }
          for (const item in credentialBaseSchema) {
            switch (item) {
              case "id":
                mapping[item] = "<uuid>"
                break
              case "issuer":
                mapping[item] = {
                  id: "<issuerDid>"
                }
                break
              case "issuanceDate":
                mapping[item] = "<timestamp-ebsi>"
                break
              case "validFrom":
                mapping[item] = "<timestamp-ebsi>"
                break
              case "issued":
                mapping[item] = "<timestamp-ebsi>"
                break
              case "validUntil":
                mapping[item] = "<timestamp-in:365d>"
                break
              case "expirationDate":
                mapping[item] = "<timestamp-in:365d>"
                break
              default:
                break
            }
          }
          for (const item in payload) {
            const itemVal = payload[item]
            if (typeof itemVal === "string") {
              if (itemVal[0] === "<" && itemVal[itemVal.length - 1] === ">") {
                const injectionFieldName = getInjectionNameForPayload(credential, item)
                if (injectionFieldName === "/") {
                  // Special case if the field needs to be injected in the root of the credential object
                  body.credentialData[field] = payload[field]
                } else {
                  if (!mapping[injectionFieldName]) {
                    mapping[injectionFieldName] = {}
                  }
                  mapping[injectionFieldName][item] = itemVal
                }
              }
            }
          }
          body.mapping = mapping

          // Facemos a petición de OID4VC á API de walt.id
          const options = {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              accept: "*/*",
              statusCallbackUri: Meteor.absoluteUrl() + "bridge/ssi/vc/status/" + offer._id._str
              //statusCallbackUri: `https://4313-88-16-104-150.ngrok-free.app/bridge/ssi/vc/status/${offer._id._str}`
            },
            body: JSON.stringify(body)
          }
          const apiHost = Meteor.settings.ssi.issuerApiHost || "localhost:7002"
          const waltidResponse = await fetch(`${Meteor.settings.ssi.issuerApiProtocol || "http"}://${apiHost}/openid4vc/jwt/issue`, options)
          const credentialOffer = await waltidResponse.text()
          const QRCode = await qrcode.toDataURL(credentialOffer)
          const state = Random.id(16) // ?
          if (offerId && offer) {
            // Actualizar a info na base de datos
            OIDCVCOffers.update({_id: offer._id}, {
              $set: {
                QRCode: QRCode,
                url: credentialOffer,
                response: { data: credentialOffer },
                payload: {
                  credentialData: payload,
                  credentialSchema: credential.credential_settings.base_schema_url
                },
                status: offer.status === "expired" ? "pending" : offer.status,
                state: state,
                session_id: credentialOffer.replace(`openid-credential-offer://${apiHost}/?credential_offer_uri=https%3A%2F%2F${apiHost}%2Fopenid4vc%2FcredentialOffer%3Fid%3D`, "")
              }
            })

            Meteor.setTimeout(() => {
              OIDCVCOffers.update({ _id: offer._id, status: "pending" }, { $set: { status: "expired" } })
            }, 300000)
          } else {
            // Meter a info na base de datos
            let DBPayload = {
              createdBy: {uid: Meteor.userId(), uname: Meteor.user().username, uavatar: Meteor.user().profile.avatar},
              credentialSchema: {
                cid: credential._id,
                cname: credential.name,
                cslug: credential.slug,
                cdescription: credential.description
              },
              issuer: {
                oid: org._id,
                oname: org.profile.name,
                oslug: org.slug
              },
              state,
              status: "pending",
              payload: {
                credentialData: payload,
                credentialSchema: credential.credential_settings.base_schema_url
              },
              response: { data: credentialOffer },
              QRCode,
              url: credentialOffer,
              session_id: credentialOffer.replace(`openid-credential-offer://${apiHost}/?credential_offer_uri=https%3A%2F%2F${apiHost}%2Fopenid4vc%2FcredentialOffer%3Fid%3D`, "")
            }
            if (targetOrg) {
              DBPayload.owner = {
                oid: targetOrg._id,
                oname: targetOrg.profile.name,
                oslug: targetOrg.slug
              }
            } else if (payload?.id) {
              DBPayload.owner_did = payload.id
            }
            OIDCVCOffers.insert(DBPayload)
          }
          
          return {
            url: credentialOffer,
            body: body,
            state,
            QRCode
          }
        } else {
          throw new Error(`createVCOffer ERROR: The public/private key pair stored for profile ${issuerProfileSlug} in organization ${org.slug} is invalid.`)
        }
      }
      return false
    } catch (error) {
      console.log(error)
      throw new Error("Credential offer failed: " + error.message)
    }
  }
})
