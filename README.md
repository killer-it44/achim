# Achim
Dumbest Continuous Delivery server ever. Zero dependencies. 50 lines of code.

## Quickstart
_You need Node.js and Git on your target machine, both maintained on the target machine's PATH_
- Copy [`achim.js`](achim.js) to your target machine and run `node achim.js`, Achim will listen on port 3000
- Configure a [webhook](https://developer.github.com/webhooks/creating/) for your repository, use the root URL of your Achim instance + `application/json` format
- Your pipeline should be maintained as `pipeline.sh` in your repository root directory ([make sure it is executable](https://askubuntu.com/questions/229589/how-to-make-a-file-e-g-a-sh-script-executable-so-it-can-be-run-from-a-termi))

Once you push to branch `main`, Achim will clone the repository and invoke the pipeline.sh script. Then it's all yours.

## Options

None of the below options are mandatory. All have meaningful defaults / fallback strategies.

| Variable Name | Default Value | Description |
| --- | --- | --- |
| `PORT` | `3000` | TCP port Achim should listen to. |
| `ACHIM_GIT_USER` | | Git user for cloning the repo. Can be ommitted if the process running Achim already has Git credentials configured elsewhere. | 
| `ACHIM_GIT_TOKEN` | | Git token for cloning the repo. Can be ommitted if the process running Achim already has Git credentials configured elsewhere. |
| `ACHIM_WEBHOOK_SECRET` |  | Secret used to protect Achim from 'foreign' repositories sending WebHook triggers to it. If provided, the same secret needs to be maintained in the [Webhook configuration on Github](https://developer.github.com/webhooks/creating/#secret) |
| `ACHIM_BRANCH_FILTER` | `refs/heads/main` | Only changes to the listed branch(es) will invoke the pipeline. Regular expressions are supported. |
| `ACHIM_PIPELINE_WORKDIR` | cwd | Working directory. Repo will be cloned in sub dir `current`. Defaults to current working directory. |
| `ACHIM_PIPELINE_COMMAND` | `./pipeline.sh` | Command to invoke the pipeline. Can leverage any technology, e.g. `node pipeline.js` if you want to write the pipeline in JavaScript. | 

## Credentials

Achim will forward environment variables from its own process to your pipeline. So the simplest way is to provide your credentials to your Achim process as env variables, then they will be accessible from within your pipeline. 

## FAQ
TL;DR: the features you're asking for will never come. Cause you can solve it otherwise. [And better](#inspiration). Deal with it.

- Does Achim have a browser UI?
  - Answer: Nope. To do what? It's just a dumb task scheduler. If you want to read the logs, have a look at the console (and of course in production, you are using a [log tool](#inspiration) aren't you?). Using browser UIs for analysis is a disaster. Gotta be honest with you.
- Is there any kind of scaling feature, e.g. Achim can handle multiple pipelines of multiple repos, and probably dispatches then the work to slave nodes to boost the performance?
  - Answer: Nope. If you have multiple projects and performance is an issue, create one Achim instance per repo and configure your webhooks accordingly, done. Or, if you love complexity, [use a load balancer](#inspiration) (e.g. nginx, or the one that your cloud infrastructure anyway offers) to distribute the load among multiple Achim instances.
- Does Achim directly support other pipeline languages like Python, Groovy, Node.js?
  - Answer: Nope. Cause you can do that yourself already. Just invoke your Python, Groovy, Node.js, whatever script from your `pipeline.sh` file. Done.
- Does Achim have some features to automate tool installation?
  - Answer: Nope. Ever heard of Docker? It's supposed to do just that job. Learn how to use it. We don't implement proprietary bs for stuff that established technologies do _way_ better.
- Does Achim support HTTPS?
  - Answer: Nope. Solve it with the technology your cloud provider anyway offers (e.g. configure AWS loadbalancer, this also does SSL termination etc.), or [put a stupid nginx or whatever proxy in front](#inspiration), they do the job very well and are all proven to be secure & performant by millions of users.
- Is it possible to parallelize pipeline executions, and then probably have a feature to lock particular pipeline sections?
  - Answer: Nope. The next pipeline execution will be processed when the current one is finished. Keep your pipeline fast, then you won't have that problem. Long-running stuff like security scans is anyway often handled better using scheduled/nightly jobs, since scan results can change independent of changes to your code (when new vulnerabilities of used libraries get reported). And go read the next question.
- But...we need this, cause we have so many developers committing to the repo, it's faster than the pipeline can process...please?
  - Answer: Still no. Your problem if you have so many developers sharing the same code base. Ever heard of Conway's law, or about Microservice architecture? Fix your org setup & code dependencies. Achim will not offer features that make it convenient to live with bad code and org setup, cause then these things don't get fixed. As an alternative, there are a lot of Continuous Delivery systems and services out there which take money for features allowing you to keep your broken approach to software development (selling of indulgences).
- Can you offer some reporting capabilities, e.g. store test results etc?
  - Answer: Nope. You can do that yourself as part of your pipeline. Then you're free to use whatever repository/db technology to store your stuff. This gives you full control over the data and the query language, so that you can get just the insight you need. And there's excellent dashboard tools out there to give you nice visualizations.
- How about support for specific branches, e.g. release branches?
  - Answer: Nope. "main" is a good default, and if you have maintenance branches, that's your problem. Fix your development approach towards true continuous delivery, so that you only need a "main" branch. If you need a different branch name in your project, feel free to adjust the filtr line in [achim.js](achim.js) - or make it configurable through a file or startup parameter, I'd happily merge your PR!
- And how about PR branches?
  - Answer: Nope. If you want to use PRs, that's ok, feel free to do so. But Achim doesn't care. When you merge your PR into main, Achim will do his job, and if you mess things up, the pipeline will notify you fast. Fix it then. You are a small team and this won't be an issue. If you're not a small team - see above.
- Can logging be configured? 
  - Answer: Nope. Achim logs to stdio, like modern cloud apps do. This is good for local development. And in production, [use a proper tool like systemd](#inspiration) which digests stdio very well, and gives you good log management.
- Does Achim aspire to replace Jenkins?
  - Answer: Nope. Many people still love Jenkins and that's ok. No hard feelings. I and some colleagues just did this in our spare time to show that most CD servers tend to be bloated monsters that don't do much after all. Or rather, many of the things they do, they better shouldn't. If you want to play around with Achim, I don't mind either.
- Does Achim have a logo?
  - Answer: [Of course](achim.asciiart).

## Inspiration
Above we told most features will not be part of Achim since you can solve it otherwise. Here some ideas how this can be done:

- [Configure a Node.js app as service using systemd](https://nodesource.com/blog/running-your-node-js-app-with-systemd-part-1/) - note you also need to [configure the working directory](https://www.digitalocean.com/community/questions/trying-to-change-workingdirectory-of-systemd-service-unit)!
- [Read the log journal of a systemd service](https://www.loggly.com/ultimate-guide/using-journalctl/)
- [Live read of service journal](https://unix.stackexchange.com/questions/129416/listening-for-journalctl-changes)
- [Note that systemd will by default automatically delete old journals to free up disk space - good thing](https://www.loggly.com/ultimate-guide/managing-journal-size/)
- [Run multiple Node.js app instances on the same machine using systemd and nginx as load balancer](https://nodesource.com/blog/running-your-node-js-app-with-systemd-part-2)
- [nginx as https server / for ssl termination](http://nginx.org/en/docs/http/configuring_https_servers.html)
