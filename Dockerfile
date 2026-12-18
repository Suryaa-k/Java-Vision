# JAVA VISION — Node web server + JDK 21 (javac and the JDI debugger used by the visualizer)
FROM node:20-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dependencies

FROM node:20-bookworm-slim
# Bring in a full JDK (the visualizer needs jdk.jdi, which a JRE does not include)
COPY --from=eclipse-temurin:21-jdk /opt/java/openjdk /opt/java/openjdk
ENV JAVA_HOME=/opt/java/openjdk \
    PATH=/opt/java/openjdk/bin:$PATH \
    NODE_ENV=production \
    MAX_CONCURRENT_JOBS=1 \
    JAVA_TOOL_OPTIONS="-Dfile.encoding=UTF-8"
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json server.js ./
COPY java ./java
COPY data ./data
COPY public ./public
# Run as an unprivileged user; learner programs inherit this user
RUN useradd --system --create-home --shell /usr/sbin/nologin jv && chown -R jv:jv /app
USER jv
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://localhost:'+(process.env.PORT||3000)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
