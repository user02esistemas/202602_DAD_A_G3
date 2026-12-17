FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY pom.xml .
# Pass credentials at runtime and leave local defaults out of the image.
RUN --mount=type=bind,source=src,target=/project-src,readonly \
    --mount=type=cache,target=/root/.m2 \
    cp -R /project-src ./src \
    && sed -i -E '/^(spring\.datasource\.(url|username|password)|jwt\.secret|brevo\.(api-key|sender\.email))=/d' src/main/resources/application.properties \
    && mvn -B -ntp -DskipTests package \
    && cp target/backend-*.jar /perunec.jar

FROM eclipse-temurin:21-jre-jammy
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /app/uploads/products \
    && chown -R 10001:10001 /app
WORKDIR /app
COPY --from=build --chown=10001:10001 /perunec.jar /app/perunec.jar
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/perunec.jar"]
