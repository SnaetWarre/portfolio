// The address, put together only when someone uses it. The pages show it as
// "[at]" and "[dot]", so bots that collect addresses find nothing to take.
// Backwards, because the build glues split strings back together.
export const emailAddress = () => [..."moc.duolci teanserraw"].reverse().join("").replace(" ", "@");
