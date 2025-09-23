Router.route(
  "/credentials",
  function () {
    const self = this
    document.title = "Credentials Dashboard"
    self.redirect("/credentials/issue")
  },
  {
    name: "credentials-dashboard",
    controller: "IssuerController",
    //neededRole: "collaborator",
    template: "issuerIndex"
  }
)

Router.route(
  "/credentials/configuration/profiles",
  function () {
    const self = this
    document.title = "Credentials Dashboard configuration"
    Tracker.autorun(function () {
      self.render("issuerManageHeaderBreadcrumb", {
        to: "headerBreadcrumb"
      })
      self.render("issuerProfiles", {
        data() {
          return { }
        }
      })
    })
  },
  {
    name: "credentials-profiles",
    controller: "IssuerController",
    //neededRole: "collaborator",
    template: "issuerProfiles",
    waitOn() {
      return [ ]
    }
  }
)

Router.route(
  "/credentials/configuration/profiles/:_slug",
  function () {
    const self = this
    document.title = "Credentials Dashboard configuration"
    Tracker.autorun(function () {
      self.render("issuerManageHeaderBreadcrumb", {
        to: "headerBreadcrumb"
      })
      self.render("issuerProfile", {
        data() {
          return { }
        }
      })
    })
  },
  {
    name: "credentials-profile",
    controller: "IssuerController",
    //neededRole: "collaborator",
    template: "issuerProfile",
    waitOn() {
      return [ ]
    }
  }
)

Router.route(
  "/credentials/configuration/email-templates",
  function () {
    const self = this
    document.title = "Credentials Dashboard configuration"
    const notificationSubs = Meteor.subscribe("myNotificationTemplates")
    Tracker.autorun(function () {
      if (notificationSubs.ready()) {
        const templates = NotificationTemplates.find({ "owner.oid": org._id }).fetch()
        self.render("issuerEmailTemplates", {
          data() {
            return {
              slug: self.params._slug,
              organization: org,
              templates: templates
            }
          }
        })
      } else {
        self.render("loading")
      }
    })
  },
  {
    name: "credentials-email-templates",
    controller: "IssuerController",
    //neededRole: "collaborator",
    template: "issuerEmailTemplates"
  }
)

Router.route(
  "/credentials/landing",
  function () {
    const self = this
    document.title = "Credentials Dashboard landing"

    self.render("issuerManageHeaderBreadcrumb", {
      to: "headerBreadcrumb"
    })
    self.render()
  },
  {
    name: "credentials-landing",
    //controller: "ATSController",
    //neededRole: "collaborator",
    template: "issuerLanding"
  }
)

Router.route(
  "/credentials/schemas",
  function () {
    const self = this
    document.title = "Issuer credentials"
    Tracker.autorun(function () {
      self.render("issuerManageHeaderBreadcrumb", {
        to: "headerBreadcrumb"
      })
      self.render("issuerCredentials", {
        data() {
          return {
            slug: self.params._slug,
            organization: org
          }
        }
      })
    })
  },
  {
    name: "credentials-schemas",
    controller: "IssuerController",
    //neededRole: "collaborator",
    template: "issuerCredentials",
  }
)


Router.route(
  "/credentials/schemas/presentation-definitions",
  function () {
    const self = this
    document.title = "Credentials Dashboard configuration"
    Tracker.autorun(function () {
      self.render("issuerManageHeaderBreadcrumb", {
        to: "headerBreadcrumb"
      })
      self.render("presentationDefinitions", {
        data() {
          return {
            slug: self.params._slug,
            organization: org,
            presentationDefinitions: presentationDefinitions
          }
        }
      })
    })
  },
  {
    name: "credentials-presentation-definitions",
    controller: "IssuerController",
    //neededRole: "collaborator",
    template: "issuerPresentationDefinitions",
  }
)

Router.route(
  "/credentials/schemas/presentation-definitions/:_pid",
  function () {
    const self = this
    document.title = "Credentials Dashboard configuration"
    Tracker.autorun(function () {
      self.render("issuerManageHeaderBreadcrumb", {
        to: "headerBreadcrumb"
      })
      self.render("presentationDefinition", {
        data() {
          return {
            slug: org.slug,
            organization: org,
            presentationDefinition: presentationDefinition
          }
        }
      })
    })
  },
  {
    name: "credentials-presentation-definition",
    controller: "IssuerController",
    //neededRole: "collaborator",
    template: "presentationDefinition"
  }
)

Router.route(
  "/credentials/activity",
  function () {
    const self = this
    document.title = "Issuance history"
    OIDCVCOffersSubs.subscribe("myOrgVCOffers")
    OIDCVPRequestsSubs.subscribe("myOrgVPRequests")
    Tracker.autorun(function () {
      self.render("issuerManageHeaderBreadcrumb", {
        to: "headerBreadcrumb"
      })
      self.render("issuerHistory")
    })
  },
  {
    name: "credentials-activity",
    controller: "IssuerController",
    //neededRole: "collaborator",
    template: "issuerHistory",
  }
)

Router.route(
  "/credentials/issue",
  function () {
    const self = this
    document.title = "Credentials Dashboard"
    const notificationSubs = Meteor.subscribe("myNotificationTemplates")
    Tracker.autorun(function () {
      if (notificationSubs.ready()) {
        const templates = NotificationTemplates.find({ "owner.oid": ""/* Meteor.user()._id */ }).fetch()
        self.render("issuerManageHeaderBreadcrumb", {
          to: "headerBreadcrumb"
        })
        self.render("issuerIndex", {
          data() {
            return {
              emailTemplates: templates
            }
          }
        })
      } else {
        self.render("loading")
      }
    })
  },
  {
    name: "credentials-issue",
    controller: "IssuerController",
    template: "issuerIndex",
    waitOn() {
      /*if (!Meteor.user()) return*/
      return [
        Meteor.subscribe("myCredentials")
      ]
    }
  }
)