FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /workspace

COPY maven-settings.xml ./
COPY pom.xml ./
RUN mvn -s maven-settings.xml -q -DskipTests dependency:go-offline

COPY src ./src
RUN mvn -s maven-settings.xml -q -DskipTests package

FROM eclipse-temurin:17-jre
WORKDIR /app

ENV TZ=Asia/Shanghai \
    JAVA_OPTS="-Duser.timezone=Asia/Shanghai -XX:MaxRAMPercentage=75.0"

COPY --from=build /workspace/target/agentscope-backend-*.jar /app/app.jar

EXPOSE 8080
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar /app/app.jar"]
