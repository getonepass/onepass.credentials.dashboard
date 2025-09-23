Template.presentCredential.onCreated(function () {})

Template.presentCredential.onRendered(function () {})

Template.presentCredential.onDestroyed(function () {})

Template.presentCredential.helpers({
  presentationDefinitionId() {
    return Router.current().params._presentationDefinitionId
  }
})

Template.presentCredential.events({})