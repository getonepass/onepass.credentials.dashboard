import fetch from "node-fetch"
import SimpleSchema from "simpl-schema"
import formToSchema from "/lib/imports/simple-form-builder.js"
import fs from "node:fs"
import slugify from "slugify"
import jwt from "jsonwebtoken"
import { marked } from "marked"
import { publicEncrypt, privateDecrypt } from "crypto"
import Notification from "/components/notifications/server/notifications.js"
import NotificationTemplate from "/components/notifications/server/templates.js"

Meteor.methods({
  storeProfileKeys: async function (did, ES256, ES256K, profileSlug) {
    check(did, String)
    check(ES256, Object)
    check(ES256K, Object)
    check(profileSlug, String)

    if (!Meteor.user() || !Meteor.user().profile?.credentialsDashboard?.profiles) {
      return false
    }

    let issuerProfile = false
    for (const profile of Meteor.user().profile.credentialsDashboard.profiles) {
      if (profile.slug === profileSlug) {
        issuerProfile = profile
      }
    }

    if (!issuerProfile) {
      return false
    }

    let secretValue = false
    if (issuerProfile.type === "ebsi") {
      let response = await fetch(`https://api-pilot.ebsi.eu/did-registry/v5/identifiers/${did}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json"
        }
      })
      const credentialBaseSchema = await response.json()
      if (credentialBaseSchema?.verificationMethod && credentialBaseSchema?.verificationMethod?.length === 2) {
        let keys = {}
        for (const publicKey of credentialBaseSchema.verificationMethod) {
          if (publicKey?.publicKeyJwk?.crv === "P-256") {
            keys.ES256 = {
              publicKeyJwk: publicKey.publicKeyJwk,
              privateKeyJwk: ES256
            }
          } else if (publicKey?.publicKeyJwk?.crv === "secp256k1") {
            keys.ES256K = {
              publicKeyJwk: publicKey.publicKeyJwk,
              privateKeyJwk: ES256K
            }
          }
        }
        if (!keys.ES256 || !keys.ES256K) {
          return false
        }
        secretValue = {
          did,
          keys
        }

        let response = await fetch(`https://api-pilot.ebsi.eu/trusted-issuers-registry/v5/issuers/${did}/attributes`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json"
          }
        })
        const ebsiIssuerAttributesData = await response.json()
        if (ebsiIssuerAttributesData.items) {
          let authorizedCredentials = []
          let addedCIDs = []
          for (const attribute of ebsiIssuerAttributesData.items) {
            if (!attribute.href) {
              continue
            }

            let attributeResponse = await fetch(attribute.href, {
              method: "GET",
              headers: {
                "Content-Type": "application/json"
              }
            })
            const attributeData = await attributeResponse.json()
            if (!attributeData.attribute?.body) {
              continue
            }
            const vcData = jwt.decode(attributeData.attribute.body, { complete: true })
            if (vcData?.payload?.vc?.credentialSubject?.accreditedFor) {
              authorizedCredentials = vcData.payload.vc.credentialSubject.accreditedFor
              /*for (const accreditation of vcData.payload.vc.credentialSubject.accreditedFor) {
                if (accreditation.schemaId) {
                  // Comprobar se temos un (ou varios) schemas con este URL na base de datos
                  const schemas = Schemas.find({ "credential_settings.base_schema_url": accreditation.schemaId }).fetch()
                  if (schemas.length > 0) {
                    for (const credential of schemas) {
                      if (addedCIDs.indexOf(credential.slug) !== -1) {
                        continue
                      }
                      authorizedCredentials.push({
                        cid: credential._id,
                        cname: credential.name,
                        cslug: credential.slug,
                        curl: credential.credential_settings.base_schema_url
                      })
                      addedCIDs.push(credential.slug)
                    }
                  }
                }
              }*/
            }
          }
          // console.log(authorizedCredentials)
          if (authorizedCredentials.length > 0) {
            console.log(authorizedCredentials)
            Meteor.users.update({
              _id: Meteor.user()._id,
              "profile.credentialsDashboard.profiles.slug": issuerProfile.slug
            }, {
              $set: {
                "profile.credentialsDashboard.profiles.$.issuable_credentials": authorizedCredentials
              }
            })
          } else {
            console.log("no credentials")
          }
        }
      }
    }
    const publicKey = fs.readFileSync(process.cwd() + "/assets/app/pem/public.pem")
    const splittedSecret = JSON.stringify(secretValue).match(/.{1,200}/g)
    if (splittedSecret && publicKey) {
      let encryptedArray = []
      for (const partialSecret of splittedSecret) {
        encryptedArray.push(publicEncrypt(publicKey, Buffer.from(partialSecret)).toString("base64"))
      }
      // Save secrets, splitted in multiple encrypted strings
      Meteor.users.update({
        _id: Meteor.user()._id,
        "profile.credentialsDashboard.profiles.slug": issuerProfile.slug
      }, {
        $set: {
          "profile.credentialsDashboard.profiles.$.secrets": encryptedArray
        }
      })
    } else {
      throw new Error("storeOrganizationKeys ERROR: Bad public keys or secret")
    }
    return true
  },
  createVCOfferRequest: async function (
    issuerId,
    issuerProfile,
    targetId,
    credentialId,
    payload,
    notificationEmail,
    senderIdentity,
    emailTemplate
  ) {
    check(issuerId, String)
    check(issuerProfile, String)
    check(targetId, String)
    check(credentialId, String)
    check(payload, Object)
    check(notificationEmail, String)

    const org = Organizations.findOne({ _id: new Mongo.ObjectID(issuerId) })
    const targetOrg = targetId ? Organizations.findOne({ _id: new Mongo.ObjectID(targetId) }) : false
    const credential = Schemas.findOne({ _id: new Mongo.ObjectID(credentialId) })
    if (
      !org ||
      !credential ||
      !credential?.credential_settings?.base_schema_url ||
      !credential?.credential_settings?.issuer_credential_id ||
      !credential?.credential_settings?.data_injection_object_name
    ) {
      return false
    }

    if (!Roles.userIsInRole(Meteor.userId(), ["admin"], `organization-${org._id._str}`)) {
      return false
    }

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
        // Recuperamos o template do email
        let template = NotificationTemplates.findOne({ _id: new Mongo.ObjectID(emailTemplate), "owner.oid": org._id })
        // Comprobar que os sender está na lista de senders da org
        let identity = null
        if (org.senders) {
          for (const sender of org.senders) {
            if (sender.email === senderIdentity) {
              identity = sender
            }
          }
        }
        if (senderIdentity === `${org.slug}@${Meteor.settings.public.emailHost}`) {
          identity = {
            email: senderIdentity,
            reply_email: senderIdentity
          }
        }
        if (!template || !identity) {
          return false
        }
        const code = Math.random().toString().substr(2, 6)
        let issuerProfileSlug = false
        for (const profile of org.services.credentials_dashboard.profiles) {
          if (profile.active && profile.slug === issuerProfile) {
            if (!profile.secrets) {
              throw new Error(`createVCOfferRequest: Issuer profile ${issuerProfile} for organization ${org.slug} has no private/public nor identity set.`)
            }
            issuerProfileSlug = profile.slug
          }
        }
        if (!issuerProfileSlug) {
          throw new Error(`createVCOfferRequest: Issuer profile ${issuerProfile} for organization ${org.slug} not found`)
        }
        let DBPayload = {
          createdBy: { uid: Meteor.userId(), uname: Meteor.user().username, uavatar: Meteor.user().profile.avatar },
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
          issuer_profile: issuerProfileSlug,
          status: "pending",
          payload: {
            credentialData: payload,
            credentialSchema: credential.credential_settings.base_schema_url
          },
          response: { data: null },
          QRCode: null,
          url: null,
          session_id: null,
          notification_email: notificationEmail,
          userPinRequired: true,
          userPin: code,
          pinLength: code.length,
          notificationConfig: {
            templateId: emailTemplate,
            templateName: template.template_name,
            senderIdentity: senderIdentity
          }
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
        const result = OIDCVCOffers.insert(DBPayload)
        // Send notification
        if (notificationEmail) {
          const notification = new Notification({
            template: new NotificationTemplate({
              source: "database",
              id: emailTemplate,
              ownerId: org._id._str
            }),
            user: Meteor.user(),
            senderId: org._id._str,
            additionalParams: {
              url: `${Meteor.absoluteUrl()}credentials/offer/${result._str}`,
              "pin code": code,
              ...payload
            },
            recipients: [notificationEmail],
            identity: identity.email,
            replyIdentity: identity.reply_email,
            emailClient: "ses"
          })
          notification.getTemplate().setBody(marked(notification.getTemplate().getBuiltBody(notification.getAdditionalParams())))
          notification.send()
        }
        return true
      }
      return false
    } catch (e) {
      Log.error(e)
      throw new Error("Credential offer request failed: " + e.message)
    }
  },
  claimVCOfferRequest: async function (offerID, pin) {
    check(offerID, String)
    check(pin, String)

    // Recover credential offer
    const offer = OIDCVCOffers.findOne({ _id: new Mongo.ObjectID(offerID) })
    if (!offer) throw new Meteor.Error(403, "not found", "Credential offer not found or not valid")
    if (offer && offer.status !== "revoked") {
      // Check if PIN code is correct
      if (pin === offer.userPin) {
        // If we already have a QR code generated, check if it's still valid
        if (offer.QRCode && offer.session_id) {
          const options = {
            method: "GET",
            headers: {
              "Content-Type": "application/json"
            }
          }
          const apiHost = `${Meteor.settings.ssi.issuerApiProtocol || "http"}://${Meteor.settings.ssi.issuerApiHost || "localhost:7002"}`
          const waltidResponse = await fetch(`${apiHost}/openid4vc/credentialOffer?id=${offer.session_id}`, options)
          const credentialOffer = await waltidResponse.json()

          if (!credentialOffer?.code === "404") {
            return offer.QRCode
          }
        }
        // Generate new session in walt.id API and new QR code
        const result = await Meteor.call(
          "createVCOffer",
          formToSchema,
          offer.issuer.oid._str,
          offer.owner ? offer.owner.oid._str : "",
          offer.credentialSchema.cid._str,
          offer._id._str,
          pin,
          offer.payload.credentialData,
          offer.issuer_profile
        )
        if (result?.QRCode) {
          return result
        }
      } else {
        throw new Meteor.Error(403, "forbidden", "Invalid PIN code")
      }
    }
    return false
  },
  revokeVCOffer: async function (requestId) {
    check(requestId, String)

    try {
      const offer = OIDCVCOffers.findOne({ _id: new Mongo.ObjectID(requestId) })
      if (offer) {
        if (!Roles.userIsInRole(Meteor.userId(), ["admin"], `organization-${offer.issuer.oid._str}`)) {
          return false
        }

        // TODO: This is only for quickly remove old offers for developing purposes, this must be removed later on
        if (offer.status === "revoked") {
          OIDCVCOffers.remove({ _id: offer._id })
        } else {
          OIDCVCOffers.update({ _id: offer._id }, { $set: { status: "revoked" } })
        }

        return true
      }
      return false
    } catch (e) {
      Log.error(e)
      throw new Error("Credential offer revocation failed: " + e.message)
    }
  },
  removeVCOffer: async function (requestId) {
    check(requestId, String)

    try {
      const offer = OIDCVCOffers.findOne({ _id: new Mongo.ObjectID(requestId) })
      if (offer) {
        if (!Roles.userIsInRole(Meteor.userId(), ["admin"], `organization-${offer.issuer.oid._str}`)) {
          return false
        }
        OIDCVCOffers.remove({ _id: offer._id })
        return true
      }
      return false
    } catch (e) {
      Log.error(e)
      throw new Error("Credential offer deletion failed: " + e.message)
    }
  },
  createNewEmailTemplate: async function (emailTemplateData) {
    check(emailTemplateData, Object)

    try {
      // Check if the email body contains the required placeholders
      if (
        emailTemplateData.email_body.indexOf("{url}") === -1 ||
        emailTemplateData.email_body.indexOf("{pin code}") === -1
      ) {
        throw new Error("createNewEmailTemplate ERROR: Missing mandatory placeholders in the email body")
      }

      // Insert the new notification template
      emailTemplateData.owner = {
        uid: Meteor.user()._id,
        uname: Meteor.user().uername
      }
      /* Meteor.users.update({}) */

      return true
    } catch (e) {
      console.log(e)
      return false
    }
  },
  removeEmailTemplate: async function (templateId) {
    check(templateId, Mongo.ObjectID)

    if (!Meteor.userId()) {
      return false
    }

    try {
      /*Meteor.users.update({ _id: Meteor.user()._id })*/
      return true
    } catch (e) {
      console.log(e)
      return false
    }
  },
  createNewIssuerProfile: async function (profileData) {
    check(profileData, Object)

    try {
      if (!Meteor.user()) {
        throw new Error("createNewIssuerProfile ERROR: No user logged in")
      }

      // Create and check profile slug
      const profileSlug = slugify(profileData.name, {
        lower: true,
        replacement: "_"
      })

      let active = true
      if (Meteor.user()?.profile?.credentialsDashboard?.profiles?.length > 0) {
        active = false
        // Check that no profile with the same name exists
        for (const profile of Meteor.user().profile.credentialsDashboard.profiles) {
          if (profile.name === profileData.name || profile.slug === profileSlug) {
            throw new Error(`createNewIssuerProfile ERROR: A profile with the name ${profileData.name} already exists.`)
          }
        }
      }

      // Insert the new profile
      Meteor.users.update(
        { _id: Meteor.user()._id },
        {
          $push: {
            "profile.credentialsDashboard.profiles": {
              name: profileData.name,
              slug: profileSlug,
              type: profileData.type,
              active: active,
              issuable_credentials: []
            }
          }
        }
      )

      return true
    } catch (e) {
      console.log(e)
      return false
    }
  },
  removeIssuerProfile: async function (profileSlug) {
    check(profileSlug, String)

    if (!Meteor.userId()) {
      return false
    }

    try {
      // TODO: Remove all offers/requests related to this profile
      Meteor.users.update(
        { _id: Meteor.user()._id },
        {
          $pull: {
            "profile.credentialsDashboard.profiles": {
              slug: profileSlug
            }
          }
        }
      )
      return true
    } catch (e) {
      console.log(e)
      return false
    }
  },
  activateIssuerProfile: async function (profileSlug) {
    check(profileSlug, String)

    if (!Meteor.userId() || !Meteor.user()?.profile?.credentialsDashboard?.profiles) {
      return false
    }

    try {
      let newProfilesArray = Meteor.user().profile.credentialsDashboard.profiles
      for (const [index, profile] of newProfilesArray.entries()) {
        if (profile.active) {
          newProfilesArray[index].active = false
        }
        if (profile.slug === profileSlug) {
          newProfilesArray[index].active = true
        }
      }
      Meteor.users.update(
        { _id: Meteor.user()._id },
        {
          $set: {
            "profile.credentialsDashboard.profiles": newProfilesArray
          }
        }
      )
      return true
    } catch (e) {
      console.log(e)
      return false
    }
  },
  createNewPresentationDefinition: async function(presentationDefinitionData) {
    check(presentationDefinitionData, Object)
    
    try {
      const org = Organizations.findOne({ _id: new Mongo.ObjectID(presentationDefinitionData.owner) })
      if (!org || !Roles.userIsInRole(Meteor.userId(), ["admin"], `organization-${org._id._str}`)) {
        throw new Error("createNewPresentationDefinition ERROR: Access denied")
      }

      // Check that no presentation with the same name exists
      const existingPresentations = PresentationDefinitions.find({ "owner.oid": org._id }).fetch()
      for (const existingPresentationDefinition of existingPresentations) {
        if (existingPresentationDefinition.name === presentationDefinitionData.name) {
          throw new Error(`createNewPresentationDefinition ERROR: A presentation definition with the name ${presentationDefinitionData.name} already exists.`)
        }
      }

      // Insert the new presentation definition
      presentationDefinitionData.owner = {
        oid: org._id,
        oslug: org.slug,
        oname: org.profile.name
      }
      PresentationDefinitions.insert({
        createdBy: {
          uid: Meteor.user()._id,
          uname: Meteor.user().username,
          uavatar: Meteor.user().profile.avatar
        },
        ...presentationDefinitionData
      })

      return true
    } catch (e) {
      console.log(e)
      return false
    }
  },
  removePresentationDefinition: async function (presentationDefinitionId, orgId) {
    check(presentationDefinitionId, String)
    check(orgId, Mongo.ObjectID)

    if (!Meteor.userId()) {
      return false
    }

    try {
      const org = Organizations.findOne({ _id: orgId })
      if (!org || !Roles.userIsInRole(Meteor.userId(), ["admin"], `organization-${org._id._str}`)) {
        throw new Error("removePresentationDefinition ERROR: Access denied")
      }

      PresentationDefinitions.remove({ _id: new Mongo.ObjectID(presentationDefinitionId) })
      return true
    } catch (e) {
      console.log(e)
      return false
    }
  },
  getIssuerProfileSecrets: async function(profileSlug) {
    check(profileSlug, String)

    try {
      const privateKey = fs.readFileSync(process.cwd() + "/assets/app/pem/private.pem")

      if (!Meteor.user()) {
        throw new Error("getIssuerProfileSecrets ERROR: Access denied")
      }

      if (!Meteor.user().profile?.credentialsDashboard?.profiles) {
        return false
      }

      let issuerProfile = null
      for (const profile of Meteor.user().profile.credentialsDashboard.profiles) {
        if (profile.slug === profileSlug) {
          issuerProfile = profile
        }
      }

      if (issuerProfile && issuerProfile?.secrets?.length > 0) {
        let decryptedJSON = ""
        for (const partialSecret of issuerProfile.secrets) {
          decryptedJSON += privateDecrypt(privateKey, Buffer.from(partialSecret, "base64"))
        }
        return JSON.parse(decryptedJSON)
      }

      return false
    } catch (e) {
      console.log(e)
      return false
    }
  }
})