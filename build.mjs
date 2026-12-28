import {mkdirSync,copyFileSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
rmSync('dist',{force:true,recursive:true})
mkdirSync('dist/server',{recursive:true})
cpSync('drizzle','dist/drizzle',{recursive:true})
const html=readFileSync('src/index.html','utf8')
new Function(html.split('<script>')[1].split('</script>')[0])
writeFileSync('dist/server/index.js',readFileSync('src/server.js','utf8').replace('/*HTML*/null',()=>JSON.stringify(html)))
