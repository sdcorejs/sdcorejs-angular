module.exports = config => {
 require('./core/versions/v20/projects/sdcorejs-angular/karma.conf.js')(config);
 config.set({port:9320,basePath:require('node:path').resolve(__dirname,'core/versions/v20/projects/sdcorejs-angular')});
};
