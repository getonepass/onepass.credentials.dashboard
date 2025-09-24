Template.issuerProfile.onRendered(function() {
  $('.ui.accordion').accordion()
})

Template.issuerProfile.helpers({
  profile: function () {
    if(!Router.current().params._slug) return false
    if (Meteor.user()?.profile?.credentialsDashboard?.profiles?.length > 0) {
      for (const profile of Meteor.user().profile.credentialsDashboard.profiles) {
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
    if (ownerOrg) {
      renderedDettachedDefaultModal = Blaze.renderWithData(
        Template.addNewIssuerProfileForm,
        {},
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
    Meteor.call("removeIssuerProfile", profileSlug, function(err, result) {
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
    Meteor.call("activateIssuerProfile", profileSlug, function(err, result) {
      $(e.currentTarget).removeClass("loading")
      if (!err && result) {
        Bert.alert("Profile activated successfully", "success", "circular-bottom-right")
      } else {
        Bert.alert("There was a problem activating the profile.", "danger", "circular-bottom-right")
      }
    })
  }
})