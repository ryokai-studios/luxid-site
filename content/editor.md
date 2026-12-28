# Set up your editor

Xenith comes with a language server, `xenith-analyzer`. It is installed together with the compiler and works in every editor that speaks the Language Server Protocol. You get errors while you type, completion, documentation on hover, go to definition, references, rename, and quick fixes. It knows Luxid too, because it reads the `[dependencies]` of your project.

## Neovim

The plugin is in the Xenith repository. It adds highlighting, indentation, and the language server. With [lazy.nvim](https://github.com/folke/lazy.nvim), clone the repository and point to the plugin's folder:

```sh
git clone https://github.com/jhayonline/xenith.git ~/xenith
```

```lua
{
  dir = "~/xenith/editors/nvim",
  name = "xenith.nvim",
  lazy = false,
  config = function()
    require("xenith").setup()
  end,
}
```

Open a `.xen` file inside a project. Misspell a function to see whether errors show up.

## Other editors

Start `xenith-analyzer` for files that end in `.xen`. It takes no arguments and talks over standard input and output. The root of a project is the folder with `xenith.toml`.

If the editor can't find it, give the whole path, which `which xenith-analyzer` prints.
