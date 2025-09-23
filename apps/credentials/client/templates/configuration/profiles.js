import SimpleSchema from "simpl-schema"
import RegEx from "/passport.schemas/lib/collections/datasources/regExp.js"

AutoForm.hooks({
  addNewIssuerProfileForm: {
    onSuccess(formType, result) {
      if (!result) {
        Bert.alert("There was a problem creating your profile. Ensure that there isn't another profile with the same name.", "danger", "circular-bottom-right")
        return false
      }
      Bert.alert("Profile created successfully", "success", "circular-bottom-right")
      return true
    }
  }
})

Template.issuerProfiles.onRendered(function() {
  $('.ui.accordion').accordion()
})

Template.issuerProfiles.events({
  "click #createIssuerProfile": function(e, template) {
    e.preventDefault()
    const modal = $("#default-modal.modal")
    const parent = $("#default-modal.modal .content").get(0)
    modal.addClass("small").removeClass("maximized").removeClass("minimized")
    $("#default-modal.modal > .header .title").text("Create new issuer profile")
    if (typeof renderedDettachedDefaultModal != "undefined") Blaze.remove(renderedDettachedDefaultModal)
    const newIssuerSchema = new SimpleSchema({
      name: {
        type: String,
        optional: false,
        label: "Display name"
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
    renderedDettachedDefaultModal = Blaze.renderWithData(
      Template.addNewIssuerProfileForm,
      {
        newIssuerSchema: newIssuerSchema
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