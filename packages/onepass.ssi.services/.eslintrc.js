module.exports = {
  parser: "babel-eslint",
  parserOptions: {
    ecmaVersion: 2020,
    allowImportExportEverywhere: true,
    ecmaFeatures: {
      jsx: true
    }
  },
  env: {
    es6: true,
    browser: true,
    node: true
  },
  plugins: ["meteor", "prettier", "import", "unicorn"],
  extends: [
    "airbnb",
    "plugin:meteor/recommended",
    "plugin:import/errors",
    "plugin:import/warnings",
    "plugin:unicorn/recommended",
    "prettier",
    "prettier/unicorn",
    "prettier/react",
    "prettier/babel"
  ],
  settings: {
    "import/resolver": "meteor"
  },
  globals: {
    Package: false,
    Npm: false,
    $: false
  },
  rules: {
    "max-len": [
      0,
      {
        code: 100
      }
    ],
    "prefer-template": 0,

    // Require constructors to use initial caps
    // http://eslint.org/docs/rules/new-cap
    // "new-cap": [
    //   2,
    //   {
    //     capIsNewExceptions: ["Match", "Match.ObjectIncluding"]
    //   }
    // ],

    // Disallow reassignment of function parameters, but allow modifying the properties of parameters
    // http://eslint.org/docs/rules/no-param-reassign
    "no-param-reassign": [
      2,
      {
        props: false
      }
    ],

    // Put a blank space before line comments except at beginning of an object or block
    // http://eslint.org/docs/rules/lines-around-comment
    "lines-around-comment": [
      2,
      {
        beforeLineComment: true,
        allowObjectStart: true,
        allowBlockStart: true
      }
    ],
    "meteor/no-session": 0,

    // "import/no-absolute-path": 0,
    // "import/extensions": 0,
    // "import/no-extraneous-dependencies": 0,

    // "meteor/audit-argument-checks": 0,
    "comma-dangle": ["error", "never"],
    "no-underscore-dangle": 0,
    "operator-linebreak": ["error", "after"],
    "object-shorthand": [
      "error",
      "always",
      {
        avoidQuotes: false
      }
    ],

    // "no-undef": "off",

    "no-plusplus": [
      "error",
      {
        allowForLoopAfterthoughts: true
      }
    ],
    eqeqeq: ["error", "smart"],
    "space-before-function-paren": 0,

    // for Meteor API's that rely on `this` context, e.g. Template.onCreated and publications

    "func-names": 0,
    "prefer-arrow-callback": 0,

    // indent: ["error", 2],
    semi: ["error", "never"],
    quotes: ["error", "double"],
    "no-unexpected-multiline": ["error"],
    "switch-colon-spacing": [0],
    "no-invalid-this": [0],
    "no-undef": [0],
    "consistent-return": [0],
    "new-cap": [1],
    "no-trailing-spaces": [
      2,
      {
        skipBlankLines: true
      }
    ],

    // Import rules
    // Disallow namespace imports
    // https://github.com/benmosher/eslint-plugin-import/blob/master/docs/rules/no-namespace.md
    "import/no-namespace": [2],

    // Enforce a convention in module import order
    // https://github.com/benmosher/eslint-plugin-import/blob/master/docs/rules/order.md
    "import/order": [
      2,
      {
        groups: [["builtin", "external"], ["internal", "parent", "sibling", "index"]]
      }
    ],

    // Require a newline after the last import/require in a group
    // https://github.com/benmosher/eslint-plugin-import/blob/master/docs/rules/newline-after-import.md
    "import/newline-after-import": [2],

    // Require modules with a single export to use a default export
    // https://github.com/benmosher/eslint-plugin-import/blob/master/docs/rules/prefer-default-export.md
    "import/prefer-default-export": [2],

    // Relax AirBNB import rules
    "import/extensions": [0],
    "import/no-absolute-path": [0],
    "import/no-extraneous-dependencies": [0],
    "import/no-named-as-default": [0],
    "import/no-unresolved": [0],
    "prettier/prettier": [
      "error",
      {
        bracketSpacing: false,
        printWidth: 120,
        tabWidth: 2,
        semi: false,
        multiline: false
      }
    ]
  },
  overrides: [
    {
      files: ["*.js", "*.jsx"]
    }
  ]
}
