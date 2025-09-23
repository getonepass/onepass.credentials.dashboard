PresentCredentialController = RouteController.extend({
  name: "PresentCredentialController",
  subscriptions() {
    // Non as meto aquí porque non mostraría o template de loading
    // Aquí podería meter aquelas polas que non é necesario esperar, por exemplo
    // this.subscribe("myOrganizations").wait()
    // this.subscribe("schemasRecordsByBucket", getContext(), this.params._vid).wait()
  },
  waitOn() {
    const subscriptions = []
    return subscriptions
  },
  data() {
    const self = this
    return {}
  }
})

Router.route("/credentials/present/:_presentationDefinitionId", {
  action() {
    const self = this
    document.title = "Present credential"

    self.render("presentCredentialHeader", {
      to: "headerBreadcrumb"
    })
    self.render("presentCredential", {})
    self.ready()
  },
  name: "presentCredential",
  controller: "PresentCredentialController",
  template: "presentCredential",
  layoutTemplate: "layoutPresentCredential"
})