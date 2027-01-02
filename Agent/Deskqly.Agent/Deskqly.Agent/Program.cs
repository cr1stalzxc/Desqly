using Deskqly.Agent;
using Deskqly.Agent.Core;

var builder = Host.CreateApplicationBuilder(args);
builder.Services.AddHostedService<SocketAgentWorker>();

var host = builder.Build();
host.Run();