Template.issuerIndex.onCreated(function () {
  const self = this
  self.activeProfile = new ReactiveVar(false)
  Session.set("issuerIndex.selectedOrganizations", [])
  Session.set("issuerIndex.selectedIssuerProfile", false)
  Session.set("issuerIndex.selectedCredential", false)
  Session.set("issuerIndex.importFileData", false)
  Session.set("issuerIndex.issuanceInProgress", false)
  Session.set("issuerIndex.selectedNotificationConfig", {})

  const contextOrganization = Organizations.findOne({ slug: getContext() })
  if (contextOrganization?.services?.credentials_dashboard?.profiles?.length > 0) {
    for (const profile of contextOrganization.services.credentials_dashboard.profiles) {
      if (profile.active) {
        self.activeProfile.set(profile)
        break
      }
    }
  }
})

Template.issuerIndex.onRendered(function () {
  this.$(".ui.dropdown").dropdown()
  this.$(".ui.search.organization").search({
    minCharacters: 3,
    cache: true,
    searchDelay: 1000,
    maxResults: 10,
    apiSettings: {
      url: "/search/organization/?keyword={query}&ebsiOnly=true",
      onResponse(apiResponse) {
        const response = {
          results: []
        }

        $.each(apiResponse.organizations, function (index, item) {
          response.results.push({
            id: item._id,
            title: item.profile.name,
            logo: item.profile.logo,
            slug: item.slug
          })
        })
        return response
      }
    },

    onSelect(result) {
      let currentOrgs = Session.get("issuerIndex.selectedOrganizations")
      let found = false
      for (const org of currentOrgs) {
        if (org.slug === result.slug) {
          found = true
        }
      }
      if (!found) {
        currentOrgs.push(result)
        Session.set("issuerIndex.selectedOrganizations", currentOrgs)
        Session.set("issuerIndex.importFileData", false)
      } else {
        Bert.alert("This organization has already been selected", "info", "circular-bottom-right")
      }
      Meteor.setTimeout(function () {
        $(".ui.search.organization").search("set value", "")
      }, 250)
    }
  })
})

Template.issuerIndex.helpers({
  activeProfile: function () {
    const profile = Template.instance().activeProfile.get()
    Session.set("issuerIndex.selectedIssuerProfile", profile.slug)
    return profile
  },
  profiles: function () {
    const profiles = []
    const contextOrganization = Organizations.findOne({ slug: getContext() })
    if (contextOrganization?.services?.credentials_dashboard?.profiles?.length > 0) {
      for (const profile of contextOrganization.services.credentials_dashboard.profiles) {
        if (profile.active) {
          profiles.push(profile)
        }
      }
    }
    return profiles
  },
  hasActiveProfile: function () {
    const profiles = false
    const contextOrganization = Organizations.findOne({ slug: getContext() })
    if (contextOrganization?.services?.credentials_dashboard?.profiles?.length > 0) {
      for (const profile of contextOrganization.services.credentials_dashboard.profiles) {
        if (profile.active) {
          return true
        }
      }
    }
    return profiles
  },
  defaultSenderIdentity: function () {
    const contextOrganization = Organizations.findOne({ slug: getContext() })
    return `${contextOrganization.slug}@${Meteor.settings.public.emailHost}`
  },
  selectedOrganizations: function () {
    return Session.get("issuerIndex.selectedOrganizations")
  },
  credentials: function () {
    let cids = []
    const profile = Template.instance().activeProfile.get()
    for (const credential of profile.issuable_credentials) {
      cids.push(credential.cid)
    }
    return Schemas.find({ _id: { $in: cids }, type: "credential" }).fetch()
  },
  selectedNotificationConfig: function () {
    return Session.get("issuerIndex.selectedNotificationConfig")
  },
  selectedCredential: function () {
    return Session.get("issuerIndex.selectedCredential")
  },
  pipelines: function () {
    return Dealrooms.find({ "owner.oslug": getContext(), status: "Active" }).fetch()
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
  "click .removeSelectedOrg": function (event, instanceTemplate) {
    let currentOrgs = Session.get("issuerIndex.selectedOrganizations")
    const targetSlug = $(event.currentTarget).attr("data-slug")
    for (const [index, org] of currentOrgs.entries()) {
      if (org.slug === targetSlug) {
        currentOrgs.splice(index, 1)
        Session.set("issuerIndex.selectedOrganizations", currentOrgs)
        return
      }
    }
  },

  "change input[name=profile]": function (event, instanceTemplate) {
    const profileSlug = $(event.currentTarget).val()
    if (profileSlug) {
      Session.set("issuerIndex.selectedIssuerProfile", profileSlug)
    } else {
      Session.set("issuerIndex.selectedIssuerProfile", false)
    }
  },
  "change input[name=credential]": function (event, instanceTemplate) {
    const schemaSlug = $(event.currentTarget).val()
    const credential = Schemas.findOne({ slug: schemaSlug })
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
    const dealroom = Dealrooms.findOne({ slug: $("input[name=pipeline]").val() })
    const credential = Session.get("issuerIndex.selectedCredential")
    const notificationConfig = Session.get("issuerIndex.selectedNotificationConfig")
    const data = {
      profileSlug,
      dealroom,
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