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

Template.addNewIssuerProfileForm.onRendered(function() {
  $('select.dropdown').dropdown()
})

Template.addNewIssuerProfileForm.events({
  "click #submitCreateProfile"(e, template) {
    e.preventDefault()
    let profileName = template.$("input[name='profile-name']").val()
    let profileType = template.$("select[name='profile-type']").val()
    Log.debug("Creating profile with name", profileName, "and type", profileType)
    if (!profileName || profileName.trim() === "") {
      Bert.alert("You must provide a profile name", "danger", "circular-bottom-right")
      return false
    }
    Meteor.call("createNewIssuerProfile", {
      name: profileName,
      type: profileType
    }, function(err, result) {
      if (err || !result) {
        Bert.alert("There was a problem creating your profile. Ensure that there isn't another profile with the same name.", "danger", "circular-bottom-right")
        return false
      }
      Bert.alert("Profile created successfully", "success", "circular-bottom-right")
      $("#default-modal.modal").modal("hide")
      return true
    })
  }
})