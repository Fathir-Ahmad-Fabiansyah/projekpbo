# Build hanya membawa source backend; .env, data, dan alat lokal tidak ikut.
FROM eclipse-temurin:21-jdk-jammy AS build
WORKDIR /build
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw
COPY src src
# Pengujian integrasi PostgreSQL dijalankan terpisah sebelum deployment.
RUN ./mvnw -B -DskipTests package

FROM eclipse-temurin:21-jre-jammy
WORKDIR /app
RUN groupadd --system foundly && useradd --system --gid foundly foundly
COPY --from=build --chown=foundly:foundly /build/target/foundly-0.0.1-SNAPSHOT.jar app.jar
USER foundly
ENV SPRING_PROFILES_ACTIVE=render
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=60.0 -XX:InitialRAMPercentage=10.0 -XX:+ExitOnOutOfMemoryError"
EXPOSE 10000
ENTRYPOINT ["java", "-jar", "app.jar"]
