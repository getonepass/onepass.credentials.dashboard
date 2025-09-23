Meteor.startup(function() {
  let subscriptionsCacheExpiration = 10
  if (Meteor.isCordova) subscriptionsCacheExpiration = 30

  OIDCVPRequestsSubs = new SubsManager({
    // maximum number of cache subscriptions
    cacheLimit: 20,

    // any subscription will be expire after 10 minutes, if it's not subscribed again
    expireIn: subscriptionsCacheExpiration
  })

  SingleOIDCVPRequestsSubs = new SubsManager({
    // maximum number of cache subscriptions
    cacheLimit: 20,

    // any subscription will be expire after 10 minutes, if it's not subscribed again
    expireIn: subscriptionsCacheExpiration
  })

  OIDCVCOffersSubs = new SubsManager({
    // maximum number of cache subscriptions
    cacheLimit: 20,

    // any subscription will be expire after 10 minutes, if it's not subscribed again
    expireIn: subscriptionsCacheExpiration
  })

  SingleOIDCVCOffersSubs = new SubsManager({
    // maximum number of cache subscriptions
    cacheLimit: 20,

    // any subscription will be expire after 10 minutes, if it's not subscribed again
    expireIn: subscriptionsCacheExpiration
  })
})
