module.exports = config => {
  require('./../core/versions/v22/projects/sdcorejs-angular/karma.conf.js')(config);
  config.set({port:9522,basePath:require('node:path').resolve(__dirname,'../core/versions/v22/projects/sdcorejs-angular')});
};
