Template.issuerCredentials.onCreated(function () {
  const self = this
  self.ready = new ReactiveVar(false)
  self.activeFilters = new ReactiveDict()

  self.autorun(function () {
    SchemasSubs.subscribe("myCustomForms", getContext())
    if (SchemasSubs.ready()) {
      self.ready.set(SchemasSubs.ready())
    }
  })
})

Template.issuerCredentials.onRendered(function (){
  const self = this
  self.autorun(() => {
    if (self.ready.get()) {
      Meteor.defer(function () {
        self.$("#showFilter.dropdown").dropdown({
          action: "select",
          onChange(value) {
            self.activeFilters.set("show", value)
          }
        })

        self.$("#statusFilter.dropdown").dropdown({
          action: "select",
          onChange(value) {
            self.activeFilters.set("status", value)
          }
        })

        self.$("#sortFilter.dropdown").dropdown({
          action: "activate",
          onChange(value) {
            self.activeFilters.set("sort", value)
          }
        })
      })
    }
  })
})

Template.issuerCredentials.helpers({
  ready() {
    return Template.instance().ready.get()
  },

  allSchemas() {
    return Schemas.find(
      {
        "owner.oslug": getContext()
      }
    )
  },

  getActiveFilter(name) {
    return Template.instance().activeFilters.get(name)
  },

  isActiveFilter() {
    return !_.isEmpty(Template.instance().activeFilters.all())
  },

  filteredForms() {
    const filter = {
      type: {$eq: "credential"},
      $or: [{ "owner.oslug": getContext() }, { $and: [{ "createdBy.uid": Meteor.userId() }, { "owner.oslug": getContext() }] }]
    }
    let sort = { sort: { name: 1 } }

    if (Template.instance().activeFilters.get("text")) {
      filter.name = {
        $regex: Template.instance().activeFilters.get("text"),
        $options: "i"
      }
    }

    if (Template.instance().activeFilters.get("status")) {
      if(Template.instance().activeFilters.get("status") === "enabled") filter.enabled = true
      else if(Template.instance().activeFilters.get("status") === "disabled") filter.enabled = false
    }

    if (Template.instance().activeFilters.get("sort")) {
      sort = { sort: { [Template.instance().activeFilters.get("sort")]: 1 } }
    }

    return Schemas.find(filter, sort)
  }
})

Template.issuerCredentials.events({
  "keyup #searchFilter"() {
    Template.instance().activeFilters.set("text", $("#searchFilter").val())
  },
  "click .clear-filters"() {
    $("#showFilter.dropdown").dropdown("set selected", "")
    $("#statusFilter.dropdown").dropdown("set selected", "")
    $("#sortFilter.dropdown").dropdown("set selected", "")
    $("#searchFilter").val("")
    Template.instance().activeFilters.clear()
  }
})