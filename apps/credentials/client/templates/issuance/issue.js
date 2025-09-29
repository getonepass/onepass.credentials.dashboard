Template.issuerIndex.onCreated(function () {
  const self = this
  self.activeProfile = new ReactiveVar(false)
  Session.set("issuerIndex.selectedIssuerProfile", false)
  Session.set("issuerIndex.selectedCredential", false)
  Session.set("issuerIndex.importFileData", false)
  Session.set("issuerIndex.issuanceInProgress", false)
  Session.set("issuerIndex.selectedNotificationConfig", {})

  if (Meteor.user()?.profile.credentialsDashboard?.profiles?.length > 0) {
    for (const profile of Meteor.user().profile.credentialsDashboard.profiles) {
      if (profile.active) {
        self.activeProfile.set(profile)
        break
      }
    }
  }
})

Template.issuerIndex.onRendered(function () {
  this.$(".ui.dropdown").dropdown()
})

Template.issuerIndex.helpers({
  activeProfile: function () {
    const profile = Template.instance().activeProfile.get()
    Session.set("issuerIndex.selectedIssuerProfile", profile.slug)
    return profile
  },
  profiles: function () {
    const profiles = []
    if (Meteor.user()?.profile?.credentialsDashboard?.profiles?.length > 0) {
      for (const profile of Meteor.user().profile.credentialsDashboard.profiles) {
        if (profile.active) {
          profiles.push(profile)
        }
      }
    }
    return profiles
  },
  hasActiveProfile: function () {
    const profiles = false
    if (Meteor.user()?.profile?.credentialsDashboard?.profiles?.length > 0) {
      for (const profile of Meteor.user().profile.credentialsDashboard.profiles) {
        if (profile.active) {
          return true
        }
      }
    }
    return profiles
  },
  defaultSenderIdentity: function () {
    return Meteor.user()?.emails?.[0]?.address
  },
  credentials: function () {
    let cids = []
    const profile = Template.instance().activeProfile.get()
    for (const credential of profile.issuable_credentials) {
      if (!credential.title || !credential.fields || credential.fields.length === 0) {
        continue
      }
      cids.push(credential.title)
    }
    return cids
  },
  selectedNotificationConfig: function () {
    return Session.get("issuerIndex.selectedNotificationConfig")
  },
  selectedCredential: function () {
    return Session.get("issuerIndex.selectedCredential")
  },
  issuanceInProgress: function () {
    return Session.get("issuerIndex.issuanceInProgress")
  },
  importFileData: function () {
    return Session.get("issuerIndex.importFileData")
  },
  importFileDataCount: function () {
    return Session.get("issuerIndex.importFileData")?.length
  }
})

Template.issuerIndex.events({
  "change input[name=profile]": function (event, instanceTemplate) {
    const profileSlug = $(event.currentTarget).val()
    if (profileSlug) {
      Session.set("issuerIndex.selectedIssuerProfile", profileSlug)
    } else {
      Session.set("issuerIndex.selectedIssuerProfile", false)
    }
  },
  "change input[name=credential]": function (event, instanceTemplate) {
    const credential = $(event.currentTarget).val()
    if (credential) {
      Session.set("issuerIndex.selectedCredential", credential)
    } else {
      Session.set("issuerIndex.selectedCredential", false)
    }
  },
  "change input[name=senderIdentities]": function (event, instanceTemplate) {
    const identity = $(event.currentTarget).val()
    let currentConfig = Session.get("issuerIndex.selectedNotificationConfig")
    currentConfig.sender = identity ? identity : false
    Session.set("issuerIndex.selectedNotificationConfig", currentConfig)
  },
  "change input[name=emailTemplates]": function (event, instanceTemplate) {
    const notificationTemplate = $(event.currentTarget).val()
    let currentConfig = Session.get("issuerIndex.selectedNotificationConfig")
    currentConfig.template = notificationTemplate ? notificationTemplate : false
    Session.set("issuerIndex.selectedNotificationConfig", currentConfig)
  },
  "change input[name=addToPipeline]"(event) {
    if ($("input[name=addToPipeline]").is(":checked")) {
      $(".dropdown.pipelineSelect").removeClass("disabled")
    } else {
      $(".dropdown.pipelineSelect").addClass("disabled")
    }
  },
  "click .open-csv-importer"(event) {
    event.preventDefault()
    const activeProfile = Template.instance().activeProfile.get()
    if (!activeProfile.secrets) {
      Bert.alert('This profile has no identity data yet. Add it in the "Profiles & Settings" page and try again.', "danger", "circular-bottom-right")
      return
    }
    const profileSlug = Session.get("issuerIndex.selectedIssuerProfile")
    const credential = Session.get("issuerIndex.selectedCredential")
    const notificationConfig = Session.get("issuerIndex.selectedNotificationConfig")
    const data = {
      profileSlug,
      credential,
      notificationConfig
    }
    const parent = $("#csvImporterPortal").get(0)
    if (typeof renderedImporterPortal != "undefined") Blaze.remove(renderedImporterPortal)
    renderedImporterPortal = Blaze.renderWithData(Template.csvImporterPortal, data, parent)
  },
  "click .continueIssue"(event) {
    Session.set("issuerIndex.importFileData", false)
    Session.set("issuerIndex.issuanceInProgress", false)
    Session.set("issuerIndex.selectedOrganizations", [])
    Session.set("issuerIndex.selectedCredential", false)
    Session.set("issuerIndex.selectedNotificationConfig", {})
    $(".ui.dropdown").dropdown("clear")
    $(".ui.search.organization").search("set value", "")
  }
})