// Все запросы /api/** приходят сюда: Nest сам разбирает путь по своим контроллерам.
// Файл намеренно на JS и только реэкспортирует сборку из server/dist — её собирает
// tsc через `nest build`, потому что esbuild на Vercel не умеет emitDecoratorMetadata,
// без которой у Nest ломается внедрение зависимостей.
module.exports = require('../server/dist/serverless').default;
