import SimpleSchema from "simpl-schema"
import RegEx from "/passport.schemas/lib/collections/datasources/regExp.js"

Template.presentationDefinition.onRendered(function() {
  $('.ui.accordion').accordion()
})

Template.presentationDefinition.helpers({
  presentationDefinitionDoc: function () {
    if(!Router.current().params._pid) return false
    return PresentationDefinitions.findOne({ _id: new Mongo.ObjectID(Router.current().params._pid) })  
  },
  verificationURL: function() {
    return `${Meteor.absoluteUrl()}credentials/present/${Router.current().params._pid}`
  }
})

Template.presentationDefinition.events({
  "click #createPresentationDefinition": function(e, template) {
    e.preventDefault()
    const modal = $("#default-modal.modal")
    const parent = $("#default-modal.modal .content").get(0)
    modal.addClass("small").removeClass("maximized").removeClass("minimized")
    $("#default-modal.modal > .header .title").text("Create new issuer profile")
    if (typeof renderedDettachedDefaultModal != "undefined") Blaze.remove(renderedDettachedDefaultModal)
    const ownerOrg = Organizations.findOne({ slug: getContext() })
    const newPresentationDefinitionSchema = new SimpleSchema({
      name: {
        type: String,
        optional: false,
        label: "Preentation definition name"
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
      profile: {
        type: String,
        optional: true,
        label: "Associated Verifier profile",
        autoform: {
          type: "select",
          options() {
            const ownerOrg = Organizations.findOne({ slug: getContext() })
            let profiles = []
            if (ownerOrg?.services?.credentials_dashboard?.profiles) {
              for (const profile of ownerOrg?.services?.credentials_dashboard?.profiles) {
                profiles.push({
                  label: profile.name,
                  value: profile.slug
                })
              }
            }
            return profiles
          }
        }
      },
      definitionJSON: {
        type: String,
        optional: false,
        label: "Definition JSON",
        autoform: {
          type: "code"
        }
      },
      callback_endpoint: {
        type: String,
        //regEx: RegEx.Url,
        optional: false,
        label: "Callback endpoint (URL to call with a POST request with the verification result)"
      },
      owner: {
        type: String,
        optional: false
      }
    })
    if (ownerOrg) {
      renderedDettachedDefaultModal = Blaze.renderWithData(
        Template.addNewPresentationDefinitionForm,
        {
          newPresentationDefinitionSchema: newPresentationDefinitionSchema,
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
  "click .removePresentationDefinition": function(e, template) {
    e.preventDefault()
    const presentationDefinitionId = $(e.currentTarget).attr("data-pid")
    if (!confirm(`Are you really sure that you want to remove this presentation definition?`)) {
      return false
    }
    $(e.currentTarget).addClass("loading")
    Meteor.call("removePresentationDefinition", presentationDefinitionId, template.data.organization._id, function(err, result) {
      $(e.currentTarget).removeClass("loading")
      if (!err && result) {
        Bert.alert("presentation definition removed successfully", "success", "circular-bottom-right")
        Router.go("/credentials/schemas/presentation-definitions")
      } else {
        Bert.alert("There was a problem removing the presentation definition.", "danger", "circular-bottom-right")
      }
    })
  }
})