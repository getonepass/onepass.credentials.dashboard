import qrcode from "qrcode"

const fetch = require("node-fetch")
import fs from "node:fs"


Meteor.methods({
  async createVPRequest(data) {
    check(data, Object)
    check(data.credentialId, Match.Maybe(String))
    check(data.payload, Match.Maybe(Object))
    check(data.presentationDefinitionId, Match.Maybe(String))

    if (!data.credentialId && !data.payload && !data.presentationDefinitionId) {
      throw new Meteor.Error("invalid-parameters", "Invalid parameters")
    }

    if (!Meteor.userId()) {
      throw new Meteor.Error("invalid-parameters", "Invalid parameters")
    }

    try {
      let presentation_definition = false
      let customEndpoint = false
      if (data.presentationDefinitionId) {
        const vPresentationDefinition = PresentationDefinitions.findOne({ _id: new Mongo.ObjectID(data.presentationDefinitionId) })
        if (vPresentationDefinition && vPresentationDefinition.active) {
          presentation_definition = vPresentationDefinition.definitionJSON
          customEndpoint = vPresentationDefinition.callback_endpoint
          data.verifier = vPresentationDefinition.owner.oslug
        }
      } else if(data.credentialId) {
        presentation_definition = fs.readFileSync(
          process.cwd() + `/assets/app/presentation-definition/${data.credentialId}.json`
        )
      }
      const payloadAsString = data.payload ? JSON.stringify(data.payload) : presentation_definition?.toString()

      if (!payloadAsString) {
        throw new Meteor.Error("invalid-parameters", "Invalid parameters")
      }

      const options = {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "*/*",
          authorizeBaseUrl: "openid4vp://authorize",
          responseMode: "direct_post",
          stateId: Random.id(16),
          //openId4VPProfile: "EBSIv3",
          statusCallbackUri: Meteor.absoluteUrl() + "bridge/ssi/vp/status"
          //statusCallbackUri: "https://4313-88-16-104-150.ngrok-free.app/bridge/ssi/vp/status"
          //"successRedirectUri":  Meteor.absoluteUrl() + "bridge/ssi/vp/result/ok/$id",
          //"errorRedirectUri": " Meteor.absoluteUrl() + "bridge/ssi/vp/result/error/$id"
        },
        body: payloadAsString
      }

      const apiHost = `${Meteor.settings.ssi.verifierApiProtocol || "http"}://${Meteor.settings.ssi.verifierApiHost || "localhost:7003"}`
      const url = apiHost + "/openid4vc/verify"

      const response = await fetch(url, options)
      let openIdUrl = await response.text()

      const state = options.headers.stateId


      if(!data.wallet || data.wallet !== "waltid") {
        // TALAO Wallet format by default
        // QR code returned by Waltid API must be corrected as client_id must be equal to response_uri when client_id_scheme = redirect_uri. See https://openid.net/specs/openid-4-verifiable-presentations-1_0.html#name-verifier-metadata-managemen
        // Additionally the format returned is not compatible with the Talao Wallet
        // openIdUrl = "openid-vc://?client_id="+url+"&request_uri=https://4313-88-16-104-150.ngrok-free.app/bridge/ssi/vp/request/" + state
        // encodedUri = encodeURIComponent("https://4313-88-16-104-150.ngrok-free.app/bridge/ssi/vp/request/") + state

        encodedUri = encodeURIComponent(Meteor.absoluteUrl() + "bridge/ssi/vp/request/") + state
        encodedClientId = encodeURIComponent(url + "/" + state)
        //encodedUri = encodeURIComponent(apiHost + "/openid4vc/request/" + state)
        openIdUrl = `openid-vc://?client_id=${encodedClientId}&request_uri=${encodedUri}`
      }
      
      let verifier = null
      if(data.verifier) {
        const org = Organizations.findOne({slug: data.verifier})
        if(org){
          verifier = {
            oid: org._id,
            oname: org.profile.name,
            oslug: org.slug
          }
        }
      }

      const QRCode = await qrcode.toDataURL(openIdUrl)

      OIDCVPRequests.insert({
        createdBy: { uid: Meteor.userId(), uname: Meteor.user().username, uavatar: Meteor.user().profile.avatar },
        verifier,
        state,
        status: "pending",
        payload: JSON.parse(payloadAsString),
        QRCode,
        url: openIdUrl,
        callbackUrl: customEndpoint ? customEndpoint : null
      })

      return state
    } catch (error) {
      console.log(error)
      Log.error(error)
    }
  }
})
