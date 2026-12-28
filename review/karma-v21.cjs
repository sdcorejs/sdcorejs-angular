module.exports = config => {
  require('./../core/versions/v21/projects/sdcorejs-angular/karma.conf.js')(config);
  config.set({port:9521,basePath:require('node:path').resolve(__dirname,'../core/versions/v21/projects/sdcorejs-angular')});
};
