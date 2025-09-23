import {
  checkIssuingAccess,
} from "/apps/credentials/both/imports/issuer.js"

IssuerController = RouteController.extend({
  name: "IssuerController",
  onBeforeAction() {
    this.next()
  },
  subscriptions() {
    // Non as meto aquí porque non mostraría o template de loading
    // Aquí podería meter aquelas polas que non é necesario esperar, por exemplo
    // this.subscribe("myOrganizations").wait()
  },
  waitOn() {
    if (!Meteor.user()) return
    const subscriptions = [
    ]
    return subscriptions
  },
  data() {
    const self = this
    if (self.ready()) {
      return { data: true }
    }
    return false
  },
  onStop() {}
})
