const jwt = require("jsonwebtoken")

Router.route("/credentials/webhooks/momentum", { where: "server" }).post(async function () {
  try {
    const self = this
    const data = typeof self.request.body === "string" ? JSON.parse(self.request.body) : self.request.body

    check(data, Object)
    check(data.id, String)

    const decodedVP = jwt.decode(data.tokenResponse?.vp_token, { complete: true })
    const verifiableCredential = jwt.decode(decodedVP?.payload?.vp?.verifiableCredential[0], { complete: false })

    // This checks the credentials was issued by an specific issuer DID
    // This code should be similar to the one used to obtain the issuer
    // public keys in /apps/credentials/server/methods/methods.js line 41.
    // The thing is that doing this will make us depend on the EBSI API for verification.
    // If this hack works fine now, it could be better to leave it like this to still be
    // able to verify, even if the EBSI API is down.
    //
    // The public key should be get by resolving the did and keys from decodedVC?.header?.kid and decodedVP?.payload?.iss
    // https://hub.ebsi.eu/tools/did-resolver
    /*
    const jwk = {
      kty: "EC",
      x: "Qn2woxNMlwhptJUDKYyY_c7HBLYeRlZRF1MtOzy_9ig",
      y: "i9s20_N-6Un_XVhUAPeqxLxC6HEJOglQNNACf8OQPEU",
      crv: "P-256"
    }

    const publicKey = jwktopem(jwk)
    const verified = jwt.verify(decodedVP.payload?.vp?.verifiableCredential[0], publicKey)

    if (!verified) {
      throw new Error("Invalid signature")
    }
    */

    //Si la credencial es credentialsSchema === "https://api-pilot.ebsi.eu/trusted-schemas-registry/v3/schemas/z4RkHAFZirc3Ad24W9yoqq161wUeEDpRecLihzGducQUb"

    if (verifiableCredential?.vc?.credentialSchema?.id === "https://api-pilot.ebsi.eu/trusted-schemas-registry/v3/schemas/zBBT88HQMktUKDwizDJV99LF4XqVagC8bT1nh4wvUKqpC") {

      let org = false
      if (verifiableCredential.vc?.credentialSubject?.VATRegistration) {
        org = Organizations.findOne({
          "legal.vat": verifiableCredential.vc?.credentialSubject?.VATRegistration
        })
      }

      if (!org && verifiableCredential.vc?.credentialSubject?.domainName) {
        org = Organizations.findOne({
          domain: verifiableCredential.vc?.credentialSubject?.domainName
        })
      }


      //calculate momentum label based in the credential subject (scoreTeamSize	scoreFoundersExperience	scoreDiversity	scoreOriginalInsight	scoreDirectorsBoard	scoreVelocity)
      let momentumLabel = "unknown"
      const averageScore = (
        verifiableCredential.vc?.credentialSubject?.scoreTeamSize +
        verifiableCredential.vc?.credentialSubject?.scoreFoundersExperience +
        verifiableCredential.vc?.credentialSubject?.scoreDiversity +
        verifiableCredential.vc?.credentialSubject?.scoreOriginalInsight +
        verifiableCredential.vc?.credentialSubject?.scoreDirectorsBoard +
        verifiableCredential.vc?.credentialSubject?.scoreVelocity
      ) / 6

      if (averageScore > 80) {
        momentumLabel = "High"
      } else if (averageScore > 50) {
        momentumLabel = "Medium"
      } else {
        momentumLabel = "Low"   
      }


      if (org) {
        //E que pasa se hai varios que coinciden???
        Organizations.direct.update(
          { _id: org._id },
          {
            $set: {
              "verification.momentum_verification": true,
              "verification.momentum_status": "verified",
              "verification.momentum_credentialId": verifiableCredential.vc.id,
              "verification.momentum_verifier": verifiableCredential.vc.issuer,
              "verification.momentum_date": new Date(),
              "signals.momentum": {
                teamSize: verifiableCredential.vc?.credentialSubject?.scoreTeamSize,
                foundersExperience: verifiableCredential.vc?.credentialSubject?.scoreFoundersExperience,
                diversity: verifiableCredential.vc?.credentialSubject?.scoreDiversity,
                originalInsight: verifiableCredential.vc?.credentialSubject?.scoreOriginalInsight,
                directorsBoard: verifiableCredential.vc?.credentialSubject?.scoreDirectorsBoard,
                velocity: verifiableCredential.vc?.credentialSubject?.scoreVelocity,
                score: averageScore
              }
            },
            $addToSet: {
              "meta.highlights": [`${momentumLabel} Momentum`, "Verified momentum"],
            }
          }
        )

        const group = `organization-${org._id._str}`
        const orgOwners = Roles.getUsersInRole(["admin"], group).fetch()

        if (orgOwners && orgOwners.length > 0) {
          for (const owner of orgOwners) {
            const emailData = {
              credentialId: verifiableCredential.vc.id,
              credentialType: "momentum",
              organization: {
                name: org.profile.name,
                slug: org.slug
              }
            }
            
            //const extraInfo = Spacebars.toHTML(emailData, Assets.getText("email-templates/relay/new-pitch-investor.html"))
            //sendNotification("generic", owner._id, Meteor.userId(), extraInfo, "Your Momentum credential has been verified!")
          }
        }

      }

    }

    const result = {
      success: true
    }

    self.response.writeHead(200, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With"
    })

    self.response.end(JSON.stringify(result))
  } catch (e) {
    Log.error(e)
    this.response.writeHead(500, {
      "Content-Type": "application/json"
    })
    this.response.end("bad request")
  }
})
