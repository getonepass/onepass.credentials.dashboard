Meteor.startup(function() {
  if (Accounts.findUserByUsername("admin")) {
    Log.info(`User ${"admin"} already exists.`)
  } else {
    Accounts.createUser({
      username: "admin",
      email: "admin@mydomain.com",
      password: "1234abc"
    })
  }
})