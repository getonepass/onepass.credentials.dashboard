Template.issuerKeys.onCreated(function () {
  const self = this
  self.orgKeysAreSet = new ReactiveVar(0)

  Meteor.call(
    "getIssuerProfileSecrets", this.data.organization._id, this.data.profile.slug, function (err, result) {
      // console.log(err, result)
      if (!err && result) {
        self.orgKeysAreSet.set(1)
      } else {
        self.orgKeysAreSet.set(2)
      }
    }
  )
})

Template.issuerKeys.onRendered(function() {
})

Template.issuerKeys.helpers({
  hasKeysSet: function() {
    return Template.instance().orgKeysAreSet.get()
  }
})

Template.issuerKeys.events({
  "click #updateKeysButton" : function(event, template) {
    event.preventDefault()

    const did = $("input[name=did]").val()
    const ES256 = {
      kty: "EC",
      x: $("input[name=private-es256-x]").val(),
      y: $("input[name=private-es256-y]").val(),
      crv: "P-256",
      d: $("input[name=private-es256-d]").val()
    }

    const ES256K = {
      kty: "EC",
      crv: "secp256k1",
      x: $("input[name=private-es256k-x]").val(),
      y: $("input[name=private-es256k-y]").val(),
      d: $("input[name=private-es256k-d]").val()
    }

    if (!did || !ES256.x || !ES256.y || !ES256.d || !ES256K.x || !ES256K.y || !ES256K.d) {
      Bert.alert("All parameters are mandatory", "danger", "circular-bottom-right")
      return
    }

    $(event.currentTarget).addClass("loading")

    Meteor.call("storeOrganizationKeys", template.data.organization._id._str, did, ES256, ES256K, template.data.profile.slug, function(err, result) {
      console.log(template)
      if (err) {
        console.log(err)
        Bert.alert("There was an error saving your keys. Please, ensure that the data and did are valid and that the did is registered in the EBSI Trusted DID registry.", "danger", "circular-bottom-right")
      } else if (result) {
        Bert.alert("DID and keys updated succesfully", "success", "circular-bottom-right")
        template.orgKeysAreSet.set(1)
      } else {
        Bert.alert("There was a problem saving your keys. Please, ensure that the data and did are valid and that the did is registered in the EBSI Trusted DID registry.", "warning", "circular-bottom-right")
      }
      $(event.currentTarget).removeClass("loading")
    })
  }
})