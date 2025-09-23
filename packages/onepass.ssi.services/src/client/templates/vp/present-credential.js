Template.ssiWalletPresent.onCreated(function () {
  const self = this
  self.state = new ReactiveVar(false)
  self.countdown = new ReactiveVar(300) // 5 minutes
})

Template.ssiWalletPresent.onRendered(function () {
  const self = this
  Meteor.call("createVPRequest", self.data,
   function (error, response) {
    if (!error && response) {
      const result = response
      //Meteor.subscribe("polled-publication", result.correlationId, result.definitionId, result.authStatusURI)
      SingleOIDCVPRequestsSubs.subscribe("VPRequestByState", result)
      self.state.set(result)

       self.countdownInterval = setInterval(() => {
        const current = self.countdown.get()
        if (current <= 0) {
          clearInterval(self.countdownInterval)
        } else {
          self.countdown.set(current - 1)
        }
      }, 1000)

    } else {
      Log.error(error, response)
    }
  })
})

Template.ssiWalletPresent.onDestroyed(function () {
  if (this.countdownInterval) {
    clearInterval(this.countdownInterval);
  }
})

Template.ssiWalletPresent.helpers({
  VPRequest() {
    const state = Template.instance().state.get()
    return OIDCVPRequests.findOne({ state })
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

Template.ssiWalletPresent.events({
  "click .copy-clipboard"(event) {
    event.preventDefault()
    const data = $(event.currentTarget).data("url")
    navigator.clipboard.writeText(data)
    Bert.alert("Copied to clipboard", "success", "circular-bottom-right")
  },
  "click .generate-new-vprequest"() {
    const self = Template.instance()
    Meteor.call("createVPRequest", self.data,
     function (error, response) {
      if (!error && response) {
        const result = response
        //Meteor.subscribe("polled-publication", result.correlationId, result.definitionId, result.authStatusURI)
        SingleOIDCVPRequestsSubs.subscribe("VPRequestByState", result)
        self.state.set(result)
        clearInterval(self.countdownInterval)
        self.countdown.set(300)
        self.countdownInterval = setInterval(() => {
          const current = self.countdown.get()
          if (current <= 0) {
            clearInterval(self.countdownInterval)
          } else {
            self.countdown.set(current - 1)
          }
        }, 1000)

      } else {
        Log.error(error, response)
      }
    })
  }
})


Template.ssiWalletPresentButton.events({
  "click .open-wallet-present"(event, templateInstance) {
    event.preventDefault()
    Log.debug("opening modal")
    const credentialId = $(event.currentTarget).data("credential-id") || templateInstance.data.credentialId
    const verifier = $(event.currentTarget).data("verifier") || templateInstance.data.verifier
    const wallet = $(event.currentTarget).data("wallet") || templateInstance.data.wallet
    const presentationDefinitionId = $(event.currentTarget).data("presentationDefinitionId") || templateInstance.data.presentationDefinitionId
    let templateToRender = Template.ssiWalletPresentChooseWallet
    if (!credentialId && !presentationDefinitionId) {
      return
    }

    const data = {}

    if (credentialId) {
      data.credentialId = credentialId
    }

    if (presentationDefinitionId) {
      data.presentationDefinitionId = presentationDefinitionId
    }

    if (verifier) {
      data.verifier = verifier
    }

    if (wallet) {
      data.wallet = wallet
      templateToRender = Template.ssiWalletPresent
    }

    const modal = $(".allPurpose.modal")
    modal.removeClass("small")
    modal.addClass("mini")
    modal.addClass("dark")
    const parent = $(".allPurpose.modal .content").get(0)
    $(parent).empty()
    $(".allPurpose.modal > .header .title").text("Present credential")
    $(".allPurpose.modal > .header").text("Present credential")
    if (typeof renderedAllPurposeModal !== "undefined") Blaze.remove(renderedAllPurposeModal)
    renderedAllPurposeModal = Blaze.renderWithData(templateToRender, data, parent)

    modal
      .modal({
        transition: "fade up",

        // detachable: false,
        closable: true,
        duration: 200,
        autofocus: false
      })
      .modal("show")
  }
})
