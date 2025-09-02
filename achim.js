const { spawnSync } = import('child_process')
const http = require('http')
const crypto = require('crypto')

function verifySignature(req, body) {
    const webhookSecret = process.env.ACHIM_WEBHOOK_SECRET || ''
    const checksum = Buffer.from(req.headers['x-hub-signature'], 'utf8')
    const digest = Buffer.from('sha1=' + crypto.createHmac('sha1', webhookSecret).update(body).digest('hex'), 'utf8')
    return (checksum.length === digest.length && crypto.timingSafeEqual(digest, checksum))
}

function parseRequest(req) {
    return new Promise(function (resolve, reject) {
        const chunks = []
        req.on('data', function (chunk) { chunks.push(chunk) })
        req.on('end', function () { resolve(Buffer.concat(chunks)) })
        req.on('error', function (error) { reject(error) })
    })
}

const server = http.createServer(async function (req, res) {
    try {
        const rawBody = await parseRequest(req)
        const body = JSON.parse(rawBody)
        if (process.env.ACHIM_WEBHOOK_SECRET && !verifySignature(req, rawBody)) {
            throw new Error(`Signature verification failed: ${req.headers['x-hub-signature']}`)
        } else if (!body.repository || !body.repository.clone_url) {
            throw new Error(`repository.clone_url property not found in ${body}`)
        }

        res.statusCode = 202
        res.end()
        if (!body.ref.match(process.env.ACHIM_BRANCH_FILTER || 'refs/heads/main')) {
            return console.log(`Branch ${body.ref} is not tracked, ignoring`)
        }
        const workDir = `${process.env.ACHIM_PIPELINE_WORKDIR || process.cwd()}/current`
        const cred = process.env.ACHIM_GIT_USER ? `${process.env.ACHIM_GIT_USER}:${process.env.ACHIM_GIT_TOKEN}@` : ''
        const url = new URL(body.repository.clone_url)
        const cloneUrlWithCreds = `${url.protocol}//${cred}${url.host}${url.pathname}`
        spawnSync('rm', ['-rf', workDir], { stdio: 'inherit' })
        spawnSync('git', ['clone', cloneUrlWithCreds, workDir], { stdio: 'inherit' })
        spawnSync(process.env.ACHIM_PIPELINE_COMMAND || './pipeline.sh', [], { cwd: workDir, stdio: 'inherit' })
    } catch (error) {
        console.error(error)
        res.statusCode = 400
        res.end()
    }
}).listen(process.env.PORT || 3000, () => {
    console.log(`Achim listen@${server.address().port}, workdir ${process.env.ACHIM_PIPELINE_WORKDIR || process.cwd()}`)
})
