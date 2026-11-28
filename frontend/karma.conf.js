// Karma config cho @angular/build:karma (Angular 22).
// Builder tu wire framework Jasmine + plugin nen file nay chi giu cau hinh trinh duyet.
module.exports = function (config) {
  config.set({
    basePath: '',
    reporters: ['progress', 'kjhtml'],
    browsers: ['Chrome'],
    customLaunchers: {
      ChromeHeadlessCI: {
        base: 'ChromeHeadless',
        flags: ['--no-sandbox', '--disable-gpu'],
      },
    },
    restartOnFileChange: true,
  });
};
