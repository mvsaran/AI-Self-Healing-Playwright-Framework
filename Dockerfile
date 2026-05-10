FROM mcr.microsoft.com/playwright:v1.44.0-jammy

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# Install browsers
RUN npx playwright install chromium

# Environment variables
ENV OPENAI_API_KEY=""
ENV MODEL_NAME="gpt-4o"

CMD ["npm", "test"]
