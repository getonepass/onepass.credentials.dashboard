import SimpleSchema from "simpl-schema"
import RegEx from "/passport.schemas/lib/collections/datasources/regExp.js"

Template.issuerProfile.onRendered(function() {
  $('.ui.accordion').accordion()
})

Template.issuerProfile.helpers({
  profile: function () {
    if(!Router.current().params._slug) return false
    const contextOrganization = Organizations.findOne({ slug: getContext() })
    if (contextOrganization?.services?.credentials_dashboard?.profiles?.length > 0) {
      for (const profile of contextOrganization.services.credentials_dashboard.profiles) {
        if (profile.slug === Router.current().params._slug) {
          return profile
        }
      }
    }
    return false  
  }
})

Template.issuerProfile.events({
  "click #createIssuerProfile": function(e, template) {
    e.preventDefault()
    const modal = $("#default-modal.modal")
    const parent = $("#default-modal.modal .content").get(0)
    modal.addClass("small").removeClass("maximized").removeClass("minimized")
    $("#default-modal.modal > .header .title").text("Create new issuer profile")
    if (typeof renderedDettachedDefaultModal != "undefined") Blaze.remove(renderedDettachedDefaultModal)
    const ownerOrg = Organizations.findOne({ slug: getContext() })
    const newIssuerSchema = new SimpleSchema({
      name: {
        type: String,
        optional: false,
        label: "Display name",
        defaultValue: ownerOrg.profile.name
      },
      logo: {
        type: String,
        optional: true,
        regEx: RegEx.Url,
        defaultValue: ownerOrg.profile.logo,
        autoform: {
          type: "iconS3",
          placeholder: "Upload an image to use as the profile logo.  (Max. 0.5MB, 512x512 pixels)",
          slingshot_directive: "imageUpload",
          crop_options: {
            width: 512,
            height: 512,
            cropSquare: true
          }
        }
      },
      type: {
        type: String,
        optional: false,
        label: "Ecosystem",
        defaultValue: "EBSI",
        autoform: {
          type: "select",
          options() {
            return [
              {
                label: "EBSI",
                value: "EBSI"
              },
              {
                label: "Other",
                value: "other"
              }
            ]
          }
        }
      },
      owner: {
        type: String,
        optional: false
      }
    })
    if (ownerOrg) {
      renderedDettachedDefaultModal = Blaze.renderWithData(
        Template.addNewIssuerProfileForm,
        {
          newIssuerSchema: newIssuerSchema,
          ownerOrg: ownerOrg._id._str
        },
        parent
      )
      modal
        .modal({
          transition: "fade up",
          closable: false,
          duration: 200
        })
        .modal("show")
    }
  },
  "click .removeIssuerProfile": function(e, template) {
    e.preventDefault()
    const profileSlug = $(e.currentTarget).attr("data-slug")
    if (!confirm(`Are you really sure that you want to remove this profile?`)) {
      return false
    }
    $(e.currentTarget).addClass("loading")
    Meteor.call("removeIssuerProfile", profileSlug, template.data.organization._id, function(err, result) {
      $(e.currentTarget).removeClass("loading")
      if (!err && result) {
        Bert.alert("Profile removed successfully", "success", "circular-bottom-right")
      } else {
        Bert.alert("There was a problem removing the profile.", "danger", "circular-bottom-right")
      }
    })
  },
  "click .activateIssuerProfile": function(e, template) {
    e.preventDefault()
    const profileSlug = $(e.currentTarget).attr("data-slug")
    $(e.currentTarget).addClass("loading")
    Meteor.call("activateIssuerProfile", profileSlug, template.data.organization._id, function(err, result) {
      $(e.currentTarget).removeClass("loading")
      if (!err && result) {
        Bert.alert("Profile activated successfully", "success", "circular-bottom-right")
      } else {
        Bert.alert("There was a problem activating the profile.", "danger", "circular-bottom-right")
      }
    })
  }
})