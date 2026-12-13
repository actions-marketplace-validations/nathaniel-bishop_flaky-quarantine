// Jest has no JUnit reporter of its own; jest-junit (npm install --save-dev jest-junit) writes one.
// jest-junit's defaults leave the file out of a test's name, so tests of one name in two files would share an id.
// These options put the file first: `src/cart.test.js > cart > adds an item`. Run Jest from the repository's root.
module.exports = {
  reporters: [
    'default',
    [
      'jest-junit',
      {
        outputDirectory: 'reports',
        outputName: 'junit.xml',
        suiteNameTemplate: '{filepath}',
        classNameTemplate: '{filepath}',
        ancestorSeparator: ' > ',
        titleTemplate: (vars) => [vars.classname, vars.title].filter(Boolean).join(' > '),
      },
    ],
  ],
};

// jest-junit writes a test that failed and then passed on a retry (jest.retryTimes) as a plain pass, so the retry is
// not seen (checked with Jest 30 and jest-junit 17). A flaky test is found when a failed job is rerun on the same
// commit and the test passes.
