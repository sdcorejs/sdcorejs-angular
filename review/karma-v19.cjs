module.exports = config => {
  require('./../core/versions/v19/projects/sdcorejs-angular/karma.conf.js')(config);
  config.set({port:9519,basePath:require('node:path').resolve(__dirname,'../core/versions/v19/projects/sdcorejs-angular')});
};
