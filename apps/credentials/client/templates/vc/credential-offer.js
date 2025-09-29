Template.ID4VCCredentialOffer.onCreated(function() {
  const self = this
  self.credentialOffer = new ReactiveVar(false)
  self.countdown = new ReactiveVar(300) // 5 minutes
})

Template.ID4VCCredentialOffer.onRendered(function() {
  const self = this

  self.countdownInterval = setInterval(() => {
    const current = self.countdown.get()
    if (current <= 0) {
      clearInterval(self.countdownInterval)
      self.credentialOffer.set(false)
    } else {
      self.countdown.set(current - 1)
    }
  }, 1000)

})

Template.ID4VCCredentialOffer.onDestroyed(function () {
  if (this.countdownInterval) {
    clearInterval(this.countdownInterval)
  }
})

Template.ID4VCCredentialOffer.helpers({
  credentialOffer() {
    return Template.instance().credentialOffer.get()
  },
  timeToExpiry() {
    const seconds = Template.instance().countdown.get()
    return seconds
  },
  timeLeft() {
    const seconds = Template.instance().countdown.get()
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }
})

Template.ID4VCCredentialOffer.events({
  "click .copy-clipboard"(event) {
    event.preventDefault()
    const data = $(event.currentTarget).data("url")
    navigator.clipboard.writeText(data)
    Bert.alert("Copied to clipboard", "success", "circular-bottom-right")
  },
  "click .retry": function (event, templateInstance) {
    $(event.currentTarget).addClass("loading")
    Meteor.call(
      "claimVCOfferRequest",
      templateInstance.data?.VCOffer?._id._str,
      templateInstance.data?.VCOffer?.userPin || false,
      function (error, result) {
        $(event.currentTarget).removeClass("loading")

        if (!error && result) {
          SingleOIDCVCOffersSubs.subscribe("VCOfferByState", result.state)
          templateInstance.credentialOffer.set(result)
          clearInterval(templateInstance.countdownInterval)
          templateInstance.countdown.set(300)
          templateInstance.countdownInterval = setInterval(() => {
            const current = templateInstance.countdown.get()
            if (current <= 0) {
              clearInterval(templateInstance.countdownInterval)
              templateInstance.credentialOffer.set(false)
            } else {
              templateInstance.countdown.set(current - 1)
            }
          }, 1000)
        } else {
          templateInstance.credentialOffer.set(false)
          Bert.alert(error.details, "danger", "circular-bottom-right")
        }
      }
    )
  }
})
