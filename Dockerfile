# if you want to deploy Achim in a cloud landscape and minimize manual tool installation, this is a good starting point
FROM node:current-alpine

# install the tools that are needed for the pipeline
RUN apk update && apk upgrade
RUN apk add --no-cache git curl openjdk11 kubectl

USER node
WORKDIR /home/node

ADD achim.js .

ENTRYPOINT [ "node", "achim.js" ]
