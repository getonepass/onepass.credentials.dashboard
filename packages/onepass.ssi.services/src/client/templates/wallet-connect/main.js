Template.ssiWalletConnect.onCreated(function() {
  const self = this
  self.state = new ReactiveVar(false)
})

Template.ssiWalletConnect.onRendered(function() {
  const self = this
  Meteor.call("createVPRequestVeramo", function(error, response) {
    if (!error && response) {
      const result = response
      console.log(response)

      //Meteor.subscribe("polled-publication", result.correlationId, result.definitionId, result.authStatusURI)
      SingleOIDCVPRequestsSubs.subscribe("VPRequestByState", result.correlationId)
      self.state.set(result.correlationId)
    } else {
      console.log(error, response)
    }
  })
})

Template.ssiWalletConnect.helpers({
  VPRequest() {
    const state = Template.instance().state.get()
    return OIDCVPRequests.findOne({state})
  }
})

Template.ssiWalletConnect.events({})
