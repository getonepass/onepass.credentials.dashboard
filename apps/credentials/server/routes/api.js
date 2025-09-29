const crypto = require('crypto');
import didJWT from "did-jwt"
import {Inngest} from "inngest"
const jwktopem = require("jwk-to-pem")
const jwt = require("jsonwebtoken")
const fetch = require("node-fetch")
const inngest = new Inngest({
  id: Meteor.settings.inngest?.name || "OnePass",
  // In SDK v2, `name` is replaced by `id`
  env: Meteor.settings.inngest?.env || "staging",
  eventKey: Meteor.settings.inngest?.eventKey || "default"
})

Router.route('/bridge/ssi/vp/result/:_result/:_status', { where: 'server' }).get(async function () {
  try {

    const self = this

    this.response.writeHead(200, {
      "Content-Type": "application/json"
    })
    const result = {
      success: true
    }
    self.response.end(JSON.stringify(result))
  } catch (e) {

    this.response.writeHead(500, {
      "Content-Type": "application/json"
    })
    this.response.end("error")
  }
})

Router.route('/bridge/ssi/vp/result/:_result', { where: 'server' }).get(async function () {
  try {

    const self = this

    this.response.writeHead(200, {
      "Content-Type": "application/json"
    })
    const result = {
      success: true
    }
    self.response.end(JSON.stringify(result))
  } catch (e) {

    this.response.writeHead(500, {
      "Content-Type": "application/json"
    })
    this.response.end("error")
  }
})

Router.route('/bridge/ssi/vp/policy', { where: 'server' }).post(async function () {
  try {
   
    const self = this

    /*
    console.log(self.request.headers)
    console.log(self.request.body)
    console.log(self.request.body.presentation_submission.descriptor_map)

    var decoded = jwt.decode(self.request.body.vp.verifiableCredential[0]);
    console.log(decoded) // bar

    */
    self.response.writeHead(200, {
      "Content-Type": "application/json"
    })
    const result = {
      success: true
    }
    self.response.end(JSON.stringify(result))
  } catch (e) {
    this.response.writeHead(500, {
      "Content-Type": "application/json"
    })
    this.response.end("error")
  }
})

Router.route("/bridge/ssi/vp/status", { where: "server" }).post(async function () {
  try {
    const self = this
    const data = typeof self.request.body === "string" ? JSON.parse(self.request.body) : self.request.body

    //Log.debug(data)
    //Log.debug(self)
  
    check(data, Object)
    check(data.id, String)

    if (data.tokenResponse?.error) {
      throw new Error(data.tokenResponse?.error_description)
    }

    const VPRequest = OIDCVPRequests.findOne({ state: data.id })

    if (!VPRequest) {
      throw new Error("VPRequest not found")
    }

    const decodedVP = jwt.decode(data.tokenResponse?.vp_token, { complete: true })
    const verifiableCredential = jwt.decode(decodedVP?.payload?.vp?.verifiableCredential[0], { complete: false })

  
    OIDCVPRequests.update(VPRequest._id, {
      $set: {
        status: "verified",
        vpToken: data.tokenResponse?.vp_token || data.tokenResponse?.id_token,
        vc: verifiableCredential, //Should we save the credential?, anyway, we need to extract the credential subject and then generate the badge
        presentationSubmission: data.tokenResponse?.presentation_submission,
        policyResults: data.policyResults
      }
    })

    VerifiableCredentials.insert({
      credentialId: verifiableCredential.vc.id,
      presentationId: VPRequest._id,
      status: "verified",
      format: "jwt",
      document: data.tokenResponse?.vp_token || data.tokenResponse?.id_token,
      parsedDocument: verifiableCredential,
      rawDocument: data,
      options: {
        showInProfile: false
      },
      createdBy: VPRequest.createdBy
    })

    //TODO (anxo): Posibilidad de integrar aquí las Automations?
    const innEvent = [
      {
        id: "Webhook-" + Random.id(5),
        name: "Webhook",
        data: {
          method: "POST",
          contentType: "application/json",
          document: data,
          url: VPRequest.callbackUrl || Meteor.absoluteUrl() + "credentials/webhooks/legal-identity-verifiable-id",
          executionId: Random.id(5)
        },
        user: null
      }
    ]

    inngest.send(innEvent)


    self.response.writeHead(200, {
      "Content-Type": "application/json"
    })

    const result = {
      success: true
    }

    self.response.end(JSON.stringify(result))
  } catch (e) {
    Log.error(e)
    const data = typeof this.request.body === "string" ? JSON.parse(this.request.body) : this.request.body

    OIDCVPRequests.update(
      { state: data.id },
      {
        $set: {
          status: "error"
        }
      }
    )
    this.response.writeHead(500, {
      "Content-Type": "application/json"
    })
    this.response.end("error")
  }
})

Router.route("/bridge/ssi/vc/status/:_offerId", { where: "server" }).post(async function () {
  const self = this
  const data = typeof self.request.body === "string" ? JSON.parse(self.request.body) : self.request.body
  Log.debug("VC STATUS CALLBACK")
  Log.debug(self.params._offerId)
  Log.debug(data)

  if (data.type === "jwt_issue") {
    const offer = OIDCVCOffers.findOne({ _id: new Mongo.ObjectID(self.params._offerId) })
    if (!offer) {
      throw new Error("Offer not found")
    }

    // verify the vp_token signature
    //const decodedVP = jwt.decode(data.data?.jwt, { complete: true })

    // TODO (xurxo): Get the issuer public key using the did resolver
    // The public key should be get by resolving the did and keys from decodedVC?.header?.kid and decodedVP?.payload?.iss
    // https://hub.ebsi.eu/tools/did-resolver
    const jwk = {
      kty: "EC",
      x: "Qn2woxNMlwhptJUDKYyY_c7HBLYeRlZRF1MtOzy_9ig",
      y: "i9s20_N-6Un_XVhUAPeqxLxC6HEJOglQNNACf8OQPEU",
      crv: "P-256"
    }

    const publicKey = jwktopem(jwk)
    const verified = jwt.verify(data.data?.jwt, publicKey)

    if (!verified) {
      throw new Error("Invalid signature")
    }


    OIDCVCOffers.update(
      { _id: offer._id },
      {
        $set: {
          status: "issued",
          "response.result": data
        }
      }
    )
  }

  self.response.writeHead(200, {
    "Content-Type": "application/json"
  })

  const result = {
    success: true
  }

  self.response.end(JSON.stringify(result))
})


Router.map(function () {
  this.route("GetVPRequestDefinition", {
    path: "/bridge/ssi/vp/request/:_sessionId",
    where: "server",
    layout: null,
    async action() {
      const self = this
      const state = this.params._sessionId
      try {
        const apiHost = `${Meteor.settings.ssi.verifierApiProtocol || "http"}://${Meteor.settings.ssi.verifierApiHost || "localhost:7003"}`
        const url = apiHost + "/openid4vc/verify"
        const requestUrl = apiHost + "/openid4vc/request/" + state

        const options = {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            accept: "*/*"
          }
        }
        const response = await fetch(requestUrl, options)
        const requestJWT = await response.text()
        const decodedRequest = jwt.decode(requestJWT, { complete: true })

        const responseData = decodedRequest.payload
        
        //client_id must be equal to response_uri when client_id_scheme = redirect_uri.
        responseData.client_id = responseData.response_uri
        //responseData.iss = "did:jwk:eyJhbGciOiJFUzI1NksiLCJ1c2UiOiJzaWciLCJrdHkiOiJFQyIsImNydiI6InNlY3AyNTZrMSIsIngiOiI2SlQxMkdKbU5KOWVGOXp4N19HQm1SekR4TjV6ejExaFFPMnRsTEUtZWFRIiwieSI6IlB1TlZoLVdySi05b3RMdkpTWE5YTVFpM3o5cjFwRms4X09TdE02amhybEUifQ"
        responseData.client_metadata.vp_formats = {
          jwt_vp: {
            alg_values_supported: ["ES256", "ES256K", "EdDSA"]
          },
          jwt_vp_json: {
            alg_values_supported: ["ES256", "ES256K", "EdDSA"]
          }
        }

        //responseData.jti = crypto.randomBytes(16).toString("hex")
        responseData.aud = "https://self-issued.me/v2"

        const privateKey = "eb319fc4a15ee6fb4e4502848efaf9bb706d3bdf52a3d8c06d64c49865ff60fc"
        const signer = didJWT.ES256KSigner(didJWT.hexToBytes(privateKey))

        didJWT
          .createJWT(responseData,
            {
              issuer: "did:jwk:eyJhbGciOiJFUzI1NksiLCJ1c2UiOiJzaWciLCJrdHkiOiJFQyIsImNydiI6InNlY3AyNTZrMSIsIngiOiI2SlQxMkdKbU5KOWVGOXp4N19HQm1SekR4TjV6ejExaFFPMnRsTEUtZWFRIiwieSI6IlB1TlZoLVdySi05b3RMdkpTWE5YTVFpM3o5cjFwRms4X09TdE02amhybEUifQ",
              signer
            },
            { alg: "ES256K" }
          )
          .then(function (token) {
            self.response.writeHead(200, {
              "Content-Type": "text/html",
              "Content-Disposition": 'attachment; filename="SESSION"',
              "Access-Control-Allow-Origin": "*",
              "Access-Control-Allow-Methods": "OPTIONS, POST, GET",
              "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With"
            })
            self.response.end(token)
          })
      } catch (error) {
        Log.error(error)
        this.response.writeHead(500, {
          "Content-Type": "application/json"
        })
        this.response.end("bad request")
      }
    }
  })
})