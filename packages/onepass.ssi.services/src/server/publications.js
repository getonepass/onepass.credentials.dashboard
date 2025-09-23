Meteor.publish("myVPRequests", function () {
  if (!Meteor.userId()) {
    return this.ready()
  }

  return OIDCVPRequests.find({ "createdBy.uid": Meteor.userId() })
})

Meteor.publish("myOrgVPRequests", function (orgSlug) {
  if (!Meteor.userId()) {
    return this.ready()
  }

  check(orgSlug, String)

  const org = Organizations.findOne({ slug: orgSlug })
  if (Roles.userIsInRole(Meteor.userId(), "team_member", `organization-${org._id._str}`)) {
    return OIDCVPRequests.find({ "verifier.oslug": orgSlug })
  }

  return this.ready()
})

Meteor.publish("VPRequestByState", function (state) {
  if (!Meteor.userId() || !state) {
    return this.ready()
  }

  check(state, String)

  return OIDCVPRequests.find({ "createdBy.uid": Meteor.userId(), state })
})

Meteor.publish("myVCOffers", function () {
  if (!Meteor.userId()) {
    return this.ready()
  }

  return OIDCVCOffers.find({ "createdBy.uid": Meteor.userId() })
})

Meteor.publish("myOrgVCOffers", function (orgSlug) {
  if (!Meteor.userId()) {
    return this.ready()
  }

  check(orgSlug, String)

  const org = Organizations.findOne({ slug: orgSlug })
  if (Roles.userIsInRole(Meteor.userId(), "team_member", `organization-${org._id._str}`)) {
    return OIDCVCOffers.find({ "issuer.oslug": orgSlug })
  }

  return this.ready()
})

Meteor.publish("VCOfferByState", function (state) {
  if (!state) {
    return this.ready()
  }

  check(state, String)

  return OIDCVCOffers.find({ state })
})


Meteor.publish("VCOfferByIdAndPin", function (id, pinCode) {
  if (!id || !pinCode) {
    return this.ready()
  }

  check(id, String)
  check(pinCode, String)

  return OIDCVCOffers.find({ _id: new Mongo.ObjectID(id), userPin: pinCode })
})


/*

const POLL_INTERVAL = 5000;


Meteor.publish('polled-publication', function (correlationId, definitionId, authStatusURI) {
  const publishedKeys = {}
  
  COLLECTION_NAME = "OIDCVPRequests"
  const VPRequest = OIDCVPRequests.findOne({ state: correlationId })

  if (!VPRequest) {
    this.ready()
    return
  }
  console.log("VPRequest", VPRequest)
  const poll = () => {
    // Let's assume the data comes back as an array of JSON documents, with an _id field, for simplicity
    const data = HTTP.post(authStatusURI, {
      auth: "demo:demo",
      params: {
        correlationId,
        definitionId
      }
    });

    console.log(data)

    try {
      if (data?.data) {
        const doc = data.data
        if (VPRequest) {
          console.log("changed")
          this.changed(COLLECTION_NAME, VPRequest._id, doc);
        } else {
          console.log("added")
          publishedKeys[doc.correlationId] = true;
          this.added(COLLECTION_NAME, VPRequest._id, doc);
        }
      }
    }
    catch (e) {
      console.log("error", e)
    }
    
  };

  poll();
  this.ready();

  const interval = Meteor.setInterval(poll, POLL_INTERVAL);

  this.onStop(() => {
    Meteor.clearInterval(interval);
  });
});
*/