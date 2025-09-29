/*import qrcode from "qrcode"
import { createAgent } from "@veramo/core"
import { OID4VCIRestClient } from "@sphereon/ssi-sdk.oid4vci-issuer-rest-client"
import { SIOPv2OID4VPRPRestClient } from "@sphereon/ssi-sdk.siopv2-oid4vp-rp-rest-client"
import { IssueStatus, IssueStatusResponse } from "@sphereon/oid4vci-common"

const agent = createAgent({
  plugins: [
    new OID4VCIRestClient({
      baseUrl: "https://agent.banqup.demo.sphereon.com/"
    }),
    new SIOPv2OID4VPRPRestClient({
      baseUrl: "https://agent.banqup.demo.sphereon.com/",
      definitionId: "sphereonWalletIdentity",
      authentication: {
        enabled: false,
        bearerToken: "demo"
      }
    })
  ]
})

Meteor.methods({
  async createVPRequestVeramo(payload) {
    const state = Random.id(16)
    const self = this
    const request = { definitionId: "sphereonWalletIdentity" }

    const authRequestURIResponse = await agent.siopClientCreateAuthRequest(request)

    console.log(authRequestURIResponse)

    qrcode.toDataURL(
      authRequestURIResponse.authRequestURI,
      Meteor.bindEnvironment(function (error, QRCode) {
        OIDCVPRequests.insert({
          createdBy: { uid: Meteor.userId(), uname: Meteor.user().username, uavatar: Meteor.user().profile.avatar },
          state: authRequestURIResponse.correlationId,
          status: "pending",
          payload: request,
          response: authRequestURIResponse,
          QRCode,
          url: authRequestURIResponse.authRequestURI,
          statusUri: authRequestURIResponse.authStatusURI
        })

        const expiresAfter = 300
        const expirationTimestamp = Date.now() + expiresAfter * 1000

        const POLL_INTERVAL = 5000

        self.authStatusHandle = Meteor.setInterval(async (args) => {
          agent
            .siopClientGetAuthStatus({
              correlationId: authRequestURIResponse.correlationId,
              definitionId: authRequestURIResponse.definitionId
            })
            .then((response) => {
              console.log("AuthStatusResponse", response)
              if (response.status === "verified") {
                Meteor.clearInterval(self.authStatusHandle)
              }

              if (response.status === "error") {
                Meteor.clearInterval(self.authStatusHandle)
                OIDCVPRequests.update(
                  {
                    state: authRequestURIResponse.correlationId
                  },
                  {
                    $set: {
                      status: "error"
                    }
                  }
                )
              }

              if (Date.now() > expirationTimestamp) response.status = "expired"
              Log.debug("Expires in " + (expirationTimestamp - Date.now()) / 1000 + " sec.")

              if (response.status === "expired") {
                Meteor.clearInterval(self.authStatusHandle)
              }

              OIDCVPRequests.update(
                {
                  state: authRequestURIResponse.correlationId
                },
                {
                  $set: {
                    status: response.status
                  }
                }
              )
            })
            .catch((error) => {
              Meteor.clearInterval(self.authStatusHandle)
              console.log(`ERROR: ${error.message}`)
              OIDCVPRequests.update(
                {
                  state: authRequestURIResponse.correlationId
                },
                {
                  $set: {
                    status: "error"
                  }
                }
              )
            })
        }, POLL_INTERVAL)
      })
    )

    return authRequestURIResponse
  },
  async createVCOfferVeramo(payload) {
    const self = this
    const state = Random.id(6)

    if (!payload)
      payload = {
        companyName: "FUNDINGBOX",
        firstName: Meteor.user().profile.name.first,
        lastName: Meteor.user().profile.name.last,
        companyEmailAddress: "blabla@bla.com",
        taxRegistrationNumber: "ES0123456789B"
      }

    const request = {
      baseUrl: "https://agent.banqup.demo.sphereon.com/",
      grants: {
        "urn:ietf:params:oauth:grant-type:pre-authorized_code": {
          "pre-authorized_code": state,
          user_pin_required: true
        }
      },
      credentialDataSupplierInput: {
        ...payload
      },
      credentials: ["banqup-legal-entity"]
    }

    const createOfferResponse = await agent.oid4vciClientCreateOfferUri(request)

    qrcode.toDataURL(
      createOfferResponse.uri,
      Meteor.bindEnvironment(function (error, QRCode) {
        OIDCVCOffers.insert({
          createdBy: { uid: Meteor.userId(), uname: Meteor.user().username, uavatar: Meteor.user().profile.avatar },
          state,
          status: "created",
          payload: request,
          response: createOfferResponse,
          QRCode,
          url: createOfferResponse.uri,
          userPinRequired: createOfferResponse.userPinRequired,
          userPin: createOfferResponse.userPin || false,
          pinLength: createOfferResponse.pinLength || false
        })

        const expiresAfter = 300
        const expirationTimestamp = Date.now() + expiresAfter * 1000

        const POLL_INTERVAL = 5000

        self.issueStatusHandle = Meteor.setInterval(async (args) => {
          agent
            .oid4vciClientGetIssueStatus({ id: state })
            .then((status) => {
              Log.debug("Expires in " + (expirationTimestamp - Date.now()) / 1000 + " sec.")

              if (status.status === IssueStatus.CREDENTIAL_ISSUED) {
                Meteor.clearInterval(self.issueStatusHandle)

                OIDCVCOffers.update(
                  {
                    state: state
                  },
                  {
                    $set: {
                      status: "issued"
                    }
                  }
                )
              } else if (status.status === IssueStatus.ERROR) {
                console.error(status.error)
                Meteor.clearInterval(self.issueStatusHandle)
                OIDCVCOffers.update(
                  {
                    state: state
                  },
                  {
                    $set: {
                      status: "error"
                    }
                  }
                )
              } else if (Date.now() > expirationTimestamp) {
                Meteor.clearInterval(self.issueStatusHandle)
                OIDCVCOffers.update(
                  {
                    state: state
                  },
                  {
                    $set: {
                      status: "expired"
                    }
                  }
                )
              }
            })
            .catch((error) => {
              Meteor.clearInterval(self.issueStatusHandle)
              console.log(`ERROR: ${error.message}`)
              OIDCVCOffers.update(
                {
                  state: state
                },
                {
                  $set: {
                    status: "error"
                  }
                }
              )
            })
        }, POLL_INTERVAL)
      })
    )

    return {
      url: createOfferResponse.uri,
      state,
      userPinRequired: createOfferResponse.userPinRequired,
      userPin: createOfferResponse.userPin || false,
      pinLength: createOfferResponse.pinLength || false
    }
  }
})
*/