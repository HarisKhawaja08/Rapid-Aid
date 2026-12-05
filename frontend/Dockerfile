FROM node:22-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG RAPID_AID_API_URL=http://backend:8000
ENV RAPID_AID_API_URL=$RAPID_AID_API_URL
RUN npm run build
CMD ["npm", "run", "start", "--", "-H", "0.0.0.0", "-p", "3000"]
