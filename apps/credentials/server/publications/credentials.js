Meteor.publish("myClaimableCredentials", function(slug) {
  if (!Meteor.userId()) {
    return this.ready()
  }

  const org = Organizations.findOne({slug: slug})
  if (org) {
    if (Roles.userIsInRole(Meteor.userId(), ["owner", "admin"], "organization-" + org._id._str)) {
      return OIDCVCOffers.find(
        { "owner.oslug": slug },
        { sort: { createdAt: -1 } }
      )
    }
  }
  
  return this.ready()
})

Meteor.publish("vcoffers.byID", function(id) {
  return OIDCVCOffers.find({_id: new Mongo.ObjectID(id)})
})

Meteor.publish("myNotificationTemplates", function() {
  if (!Meteor.userId()) {
    return this.ready()
  }

  /*const org = Organizations.findOne({slug: oslug})
  if (org) {
    if (Roles.userIsInRole(Meteor.userId(), ["team_member"], "organization-" + org._id._str)) {
      return NotificationTemplates.find(
        { "owner.oslug": oslug },
        { sort: { template_name: -1 } }
      )
    }
  }*/
  
  return this.ready()
})

Meteor.publish("myPresentationDefinitions", function(slug) {
  if (!Meteor.userId()) {
    return this.ready()
  }

  const org = Organizations.findOne({slug: slug})
  if (org) {
    if (Roles.userIsInRole(Meteor.userId(), ["owner", "admin"], "organization-" + org._id._str)) {
      return PresentationDefinitions.find(
        { "owner.oslug": slug },
        { sort: { createdAt: -1 } }
      )
    }
  }
  
  return this.ready()
})