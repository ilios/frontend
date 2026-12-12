const API_VERSION = require('./api-version.js');

module.exports = function (deployTarget) {
  var ENV = {
    build: {},
    's3-index': {
      region: 'us-west-2',
      filePattern(context) {
        return context.archiveName;
      },
      distDir(context) {
        return context.archivePath;
      },
    },
    'revision-data': {
      type: 'git-commit',
    },
    archive: {
      archiveName: 'frontend.tar.gz',
    },
    cloudfront: {
      objectPaths(context) {
        return `/${context.archiveName}`;
      },
    },
  };

  if (['staging', 'pr-preview'].includes(deployTarget)) {
    ENV.build.environment = 'production';
    ENV['s3-index'].bucket = 'frontend-archive-staging';
    ENV['s3-index'].prefix = API_VERSION;
    ENV['cloudfront'].distribution = 'E1W0LI6DFZEQOV';
  }
  if (deployTarget === 'pr-preview') {
    ENV['s3-index'].revisionKey = function () {
      return `pr_preview-${process.env.GITHUB_PR_NUMBER}`;
    };
    ENV['s3-index'].allowOverwrite = true;
  }

  if (deployTarget === 'production') {
    ENV.build.environment = 'production';
    ENV['s3-index'].bucket = 'frontend-archive-production';
    ENV['s3-index'].prefix = API_VERSION;
    ENV['cloudfront'].distribution = 'E1RJJYSB507IYA';
  }
  if (deployTarget === 'development') {
    ENV.build.environment = 'production';
    ENV.pipeline.disabled = {
      's3-index': true,
      cloudfront: true,
    };
  }

  // Note: if you need to build some configuration asynchronously, you can return
  // a promise that resolves with the ENV object instead of returning the
  // ENV object synchronously.
  return ENV;
};
