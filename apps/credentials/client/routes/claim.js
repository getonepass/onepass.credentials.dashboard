ClaimCredentialController = RouteController.extend({
  name: "ClaimCredentialController",
  subscriptions() {
    // Non as meto aquí porque non mostraría o template de loading
    // Aquí podería meter aquelas polas que non é necesario esperar, por exemplo
    // this.subscribe("myOrganizations").wait()
    // this.subscribe("schemasRecordsByBucket", getContext(), this.params._vid).wait()
  },
  waitOn() {
    const subscriptions = [/*ClaimableCredentialsSubs.subscribe("vcoffers.byID", this.params._offerID)*/]
    return subscriptions
  },
  data() {
    const self = this
    return {}
  }
})

Router.route("/credentials/offer/:_offerID", {
  action() {
    const self = this
    document.title = "Claim credential"

    self.render("claimCredentialHeader", {
      to: "headerBreadcrumb"
    })
    self.render("claimCredential", {})
    self.ready()
  },
  name: "claimCredential",
  controller: "ClaimCredentialController",
  template: "claimCredential",
  layoutTemplate: "layoutClaimCredential"
})