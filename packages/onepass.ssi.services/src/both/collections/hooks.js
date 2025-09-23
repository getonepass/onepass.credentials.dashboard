if (Meteor.isClient) {
  OIDCVPRequests.before.insert(function (userId, document_) {
    Log.debug("BEFORE OIDCVPRequest CREATED (client)", userId, document_, Meteor.user())
    console.log("BEFORE OIDCVPRequest CREATED (client)", userId, document_.payload, Meteor.user())

    document_.createdBy = {
      uid: userId,
      uname: Meteor.user().username,
      uavatar: Meteor.user().profile.uavatar
    }
  })

  OIDCVCOffers.before.insert(function (userId, document_) {
    Log.debug("BEFORE OIDCVCOffers CREATED (client)", userId, document_, Meteor.user())
    console.log("BEFORE OIDCVCOffers CREATED (client)", userId, document_.payload, Meteor.user())

    document_.createdBy = {
      uid: userId,
      uname: Meteor.user().username,
      uavatar: Meteor.user().profile.uavatar
    }
  })
} else {
  OIDCVPRequests.after.insert(function (userId, document_) {
    Log.debug("AFTER OIDCVPRequest CREATED (server)", userId, document_, Meteor.user())

    Meteor.setTimeout(() => {
      OIDCVPRequests.update({_id: document_._id, status: "pending"}, {$set: {status: "expired"}})
    }, 300000)
  })

}