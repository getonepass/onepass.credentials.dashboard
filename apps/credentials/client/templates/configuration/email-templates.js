AutoForm.hooks({
  createNewEmailTemplate: {
    onSuccess(formType, result) {
      if (!result) {
        Bert.alert("There was a problem creating your template. Ensure that you are adding both placeholders somewhere in the email body.", "danger", "circular-bottom-right")
        return false
      }
      Bert.alert("Template created successfully", "success", "circular-bottom-right")
      return true
    }
  },
  editEmailTemplate: {
    before: {
      update: function(doc) {
        if (doc.$set.email_body.indexOf("{url}") === -1 || doc.$set.email_body.indexOf("{pin code}") === -1) {
          Bert.alert("There was a problem updating your template. You need to add both placeholders somewhere in the email body.", "danger", "circular-bottom-right")
          return false
        }
        return doc
      }
    },
    onSuccess(formType, result) {
      if (!result) {
        Bert.alert("There was a problem updating your template.", "danger", "circular-bottom-right")
        return false
      }
      Bert.alert("Template updated successfully", "success", "circular-bottom-right")
      return true
    }
  }
})

Template.issuerEmailTemplates.onRendered(function() {})

Template.issuerEmailTemplates.events({
  "click #createTemplate": function(e, template) {
    e.preventDefault()
    const modal = $("#default-modal.modal")
    const parent = $("#default-modal.modal .content").get(0)
    modal.addClass("small").removeClass("maximized").removeClass("minimized")
    $("#default-modal.modal > .header .title").text("Create new email template")
    if (typeof renderedDettachedDefaultModal != "undefined") Blaze.remove(renderedDettachedDefaultModal)
    const ownerOrg = Organizations.findOne({ slug: getContext() })
    if (ownerOrg) {
      renderedDettachedDefaultModal = Blaze.renderWithData(Template.addNewEmailTemplateForm, {ownerOrg: ownerOrg._id._str}, parent)
      modal
        .modal({
          transition: "fade up",
          closable: false,
          duration: 200
        })
        .modal("show")
    }
  },
  "click .editTemplateButton": function(e, template) {
    e.preventDefault()
    const templateId = new Mongo.ObjectID($(e.currentTarget).attr("data-id"))
    const emailTemplate = NotificationTemplates.findOne({ _id: templateId })
    const modal = $("#default-modal.modal")
    const parent = $("#default-modal.modal .content").get(0)
    modal.addClass("small").removeClass("maximized").removeClass("minimized")
    $("#default-modal.modal > .header .title").text("Create new email template")
    if (typeof renderedDettachedDefaultModal != "undefined") Blaze.remove(renderedDettachedDefaultModal)
    const ownerOrg = Organizations.findOne({ slug: getContext() })
    if (ownerOrg) {
      renderedDettachedDefaultModal = Blaze.renderWithData(Template.editEmailTemplateForm, {doc: emailTemplate}, parent)
      modal
        .modal({
          transition: "fade up",
          closable: false,
          duration: 200
        })
        .modal("show")
    }
  },
  "click .removeTemplateButton": function(e, template) {
    e.preventDefault()
    const templateId = new Mongo.ObjectID($(e.currentTarget).attr("data-id"))
    const emailTemplate = NotificationTemplates.findOne({ _id: templateId })
    if (template && !confirm(`Are you really sure that you want to remove the template "${emailTemplate.template_name}"?`)) {
      return false
    }

    Meteor.call("removeEmailTemplate", templateId, function(err, result) {
      if (!err && result) {
        Bert.alert("Template removed successfully", "success", "circular-bottom-right")
      } else {
        Bert.alert("There was a problem removing the template.", "danger", "circular-bottom-right")
      }
    })
  }
})
