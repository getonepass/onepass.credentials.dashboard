Template.issuerHistory.onCreated(function () {
  const self = this
  self.layout = new ReactiveVar("table")
  self.scope = new ReactiveVar("offered")
  self.filter = new ReactiveVar("all")
})

Template.issuerHistory.onRendered(function() {})

Template.issuerHistory.helpers({

  history() {
    const query = {}
    if (Template.instance().scope.get() === "issued") {
      query["issuer.uid"] = Meteor.userId()
      query.status = "issued"
      return OIDCVCOffers.find(query, { sort: { createdAt: -1 } }).fetch()
    }
    if (Template.instance().scope.get() === "offered") {
      query["issuer.uid"] = Meteor.userId()
      query.status = {$ne: "issued"}
      return OIDCVCOffers.find(query, { sort: { createdAt: -1 } }).fetch()
    }
    if (Template.instance().scope.get() === "requested") {
      query["verifier.uid"] = Meteor.userId()
      query.status = { $ne: "verified" }
      return OIDCVPRequests.find(query, { sort: { createdAt: -1 } }).fetch()
    }
    if (Template.instance().scope.get() === "presented") {
      query["verifier.uid"] = Meteor.userId()
      query.status = "verified"
      return OIDCVPRequests.find(query, { sort: { createdAt: -1 } }).fetch()
    }
  },
  layout() {
    const layout = Template.instance().layout.get()
    return layout || "table"
  },
  scope() {
    const scope = Template.instance().scope.get()
    return scope || "all"
  },
  filter() {
    const filter = Template.instance().filter.get()
    return filter || "all"
  },
})

Template.issuerHistory.events({
  "click .layout-button .item"(event, templateInstance) {
    const layout = $(event.currentTarget).data("layout")
    templateInstance.layout.set(layout)
  },
  "click .scope-button .item"(event, templateInstance) {
    const scope = $(event.currentTarget).data("scope")
    templateInstance.scope.set(scope)
  },
  "click .filter-button .item"(event, templateInstance) {
    const filter = $(event.currentTarget).data("filter")
    templateInstance.filter.set(filter)
  },
  "click #removeSelectedOffers": function (event, template) {
    event.preventDefault()

    const total = $(".revokeCheckbox:checked").length - 1
    if (total === -1) {
      return
    }

    let confirmation = false
    if (confirm(`Are you sure you want to remove ${total + 1} credential offers?`)) {
      confirmation = true
    }

    if (confirmation) {
      $(event.currentTarget).addClass("loading")
      $(".revokeCheckbox:checked").each(function (index) {
        const offerId = $(this).attr("data-id")

        Meteor.call("removeVCOffer", offerId, function (err, result) {
          if (err || !result) {
            Log.debug(err, result)
          }

          if (index === total) {
            $(event.currentTarget).removeClass("loading")
          }
        })
      })
    }
  },
  "click #revokeSelected": function (event, template) {
    event.preventDefault()

    const total = $(".revokeCheckbox:checked").length - 1
    if (total === -1) {
      return
    }

    let confirmation = false
    if ($(".revokeCheckbox.revoked:checked").length > 0) {
      if (confirm(`Are you sure that you want to revoke ${total + 1} credentials?`)) {
        if (
          confirm(
            "Some of the selections are already revoked. If you continue, they will be removed permanently from the history. Do you wish to continue?"
          )
        ) {
          confirmation = true
        }
      }
    } else {
      if (confirm(`Are you sure that you want to revoke ${total + 1} credentials?`)) {
        confirmation = true
      }
    }

    if (confirmation) {
      $(event.currentTarget).addClass("loading")
      $(".revokeCheckbox:checked").each(function (index) {
        const offerId = $(this).attr("data-id")

        Meteor.call("revokeVCOffer", offerId, function (err, result) {
          if (err || !result) {
            Log.debug(err, result)
          }

          if (index === total) {
            $(event.currentTarget).removeClass("loading")
          }
        })
      })
    }
  },
  "click .showJsonPopup": function(event, template) {
    const type = $(event.currentTarget).attr("data-type")
    const id = $(event.currentTarget).attr("data-id")
    const vpRequest = OIDCVPRequests.findOne({ _id: new Mongo.ObjectID(id) })
    if (vpRequest) {
      const modal = $("#default-modal.modal")
      const parent = $("#default-modal.modal .content").get(0)
      modal.addClass("small").removeClass("maximized").removeClass("minimized")
      $("#default-modal.modal > .header .title").text(type === "vc" ? "Credential preview" : "Presentation preview")
      if (typeof renderedDettachedDefaultModal !== "undefined") Blaze.remove(renderedDettachedDefaultModal)
      const data = {
        title: type === "vc" ? "Credential data" : type === "payload" ? "Presentation definition" : "Policies results",
        json: ""
      }
      if (type === "vc" && vpRequest?.vc?.vc) data.json = JSON.stringify(vpRequest?.vc?.vc, null, 2)
      else if (type === "presentationDefinitions" && vpRequest?.policyResults) data.json = JSON.stringify(vpRequest?.policyResults, null, 2)
      else if (type === "payload" && vpRequest?.payload) data.json = JSON.stringify(vpRequest?.payload, null, 2)

      renderedDettachedDefaultModal = Blaze.renderWithData(Template.simpleJsonPopup, data, parent)

      modal
        .modal({
          transition: "fade up",
          closable: false,
          duration: 200
        })
        .modal("show")
      }
    }
})

Template.simpleJsonPopup.events({
  "click .copy-clipboard"(event) {
    event.preventDefault()
    const data = this.json
    navigator.clipboard.writeText(data)
    Bert.alert("Copied to clipboard", "success", "circular-bottom-right")
  },
  "click .download-json"(event) {
    event.preventDefault()
    const data = this.json
    const blob = new Blob([data], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = "data.json"
    link.click()
    URL.revokeObjectURL(url)
  }
})