import 'jb-pin-input'

Template.claimCredential.onCreated(function () {
  const self = this
  self.credentialOffer = new ReactiveVar(false)
})

Template.claimCredential.onRendered(function() {
})

Template.claimCredential.helpers({
  credentialOffer() {
    return Template.instance().credentialOffer.get()
  },
  VCOffer() {
    const credentialOffer = Template.instance().credentialOffer.get()
    if (!credentialOffer) return false
    return OIDCVCOffers.findOne({
      _id: new Mongo.ObjectID(Router.current().params._offerID)
    })
  }
})

Template.claimCredential.events({
  "click .sendPinCode": function (event, templateInstance) {
    $(event.currentTarget).addClass("loading")
    const pinCode = templateInstance.$("jb-pin-input").val()
    Meteor.call("claimVCOfferRequest", Router.current().params._offerID, pinCode, function (error, result) {
      $(event.currentTarget).removeClass("loading")
        console.log(error, result)
       if (!error && result) {
        Meteor.subscribe("VCOfferByIdAndPin", Router.current().params._offerID, pinCode)
        templateInstance.credentialOffer.set(result)
       } else {
          templateInstance.credentialOffer.set(false)
          Bert.alert(error.details, "danger", "circular-bottom-right")
        }
      
    })
  }
})