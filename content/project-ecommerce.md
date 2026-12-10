# Build an Ecommerce API with Luxid (Advanced tutorial)

This is the advanced companion to [Build a Todo API (Beginner)](/docs/project-todo). We will build a working JSON API for a small shop: customers, admins, a product catalog, a cart, a wishlist, checkout, order history, dashboards, pagination, rate limits, and product image uploads.

This lesson assumes you have finished the Todo tutorial or can already make a route, read a JSON request, and use a model. It does **not** assume you know Lua well. I will explain each new Lua shape and Luxid call before we depend on it. Keep the [Luxid docs](#the-docs-are-part-of-the-workflow) open while you work. When a method is unfamiliar, pause and look it up instead of guessing.

The example is deliberately honest about its limits: checkout creates an order and reduces inventory, but does not charge a payment card. It is a learning API, not a ready-to-deploy shop.

## What we are building

| Method | Path | Who can use it | What it does |
| --- | --- | --- | --- |
| `POST` | `/users` | Anyone, rate limited | Register a customer |
| `POST` | `/tokens` | Anyone, rate limited | Sign in and receive a bearer token |
| `GET` | `/products?category=...&after=...` | Anyone | Browse active products with cursor pagination |
| `GET` | `/products/:id` | Anyone | Read an active product |
| `POST`, `PATCH` | `/admin/products...` | Admin | Manage catalog entries |
| `POST` | `/admin/products/:id/image` | Admin | Upload an image |
| `GET`, `POST`, `PATCH`, `DELETE` | `/cart...` | Signed-in customer | Manage the customer's cart |
| `GET`, `POST`, `DELETE` | `/wishlist...` | Signed-in customer | Manage the customer's wishlist |
| `POST` | `/orders/checkout` | Signed-in customer | Turn the cart into an order |
| `GET` | `/orders...` | Owning customer | Read order history |
| `GET` | `/dashboard` | Signed-in customer | See personal account counts |
| `GET` | `/admin/dashboard` | Admin | See store totals and low stock |

All prices are stored as integer cents. For a currency with two decimal places, `1299` means 12.99. Integer prices avoid floating-point rounding in the database.

## Before we start: learn the small Lua pieces

Lua files run from top to bottom. `local` makes a name private to the current file or function. For example, `local Product = require("src.models.products")` loads a module and gives this file a local name for the returned model.

Lua tables use braces. They can hold named values like `{ name = "Notebook", stock = 5 }` and ordered values like `{ "red", "blue" }`. Luxid uses named tables for options, validation rules, and JSON response bodies.

The colon in `routes:get(...)` is Lua method syntax. It passes `routes` as the first argument automatically. These two calls mean the same thing:

```lua
routes:get("/", Products.index)
routes.get(routes, "/", Products.index)
```

We use the first form because it is easier to read. A handler is a function that receives one `context` value. The context contains the request, path parameters, signed-in user, and helper methods such as `context:json(...)`.

## 1. Start from the app and add the data foundation

The completed example lives in the [`ecommerce-api` repository](https://github.com/jhayonline/e-commerce-api). To follow along from the starter snapshot, clone it and create your own branch from the starter commit:

```sh
git clone https://github.com/jhayonline/e-commerce-api.git
cd e-commerce-api
git switch -c my-ecommerce-tutorial 21a008b
luxid doctor
```

If you already have a fresh Luxid app, keep working in it. Run commands from the folder that contains `src/application.lua`. `luxid doctor` checks that the local runtime is ready; it does not create your shop tables.

### Generate authentication

```sh
luxid gen auth
```

This generator writes an auth controller, a user model, and a migration. It also mounts the auth controller in `src/application.lua`. The generated `POST /tokens` route checks credentials and returns a token. `auth.required` is middleware: it checks the bearer token and fills in `context.user` before the route's action runs.

Now add a role column to users. Ask Luxid to make a migration file for you:

```sh
luxid gen migration add_user_roles
```

The command prints the filename it created. Open that file under `src/migrations/` and add:

```lua
local migration = {}

function migration.up(schema)
    schema:add_column("users", function(columns)
        columns:string("role", 20):default("customer")
    end)
end

function migration.down(schema)
    schema:drop_column("users", "role")
end

return migration
```

`migration` is a table. We put two functions in it because Luxid needs an `up` operation to apply a change and a `down` operation to reverse it. The `function migration.up(schema)` syntax assigns a function to the table's `up` key. `schema:add_column(...)` calls Luxid's schema builder. The default means existing users and future users start as customers.

Update `src/models/auth.lua` so the model knows the new field:

```lua
local Model = require("luxid.database.orm.model")
local field = Model.field

return Model.define("User", {
    id = field.integer(),
    name = field.string(),
    role = field.string(),
})
```

The migration changes the database. The model describes which fields Luxid may load and write. Both need the `role` field so code can read it.

### Create the product table

Create the product migration using `luxid gen migration create_products`, then open the filename printed by Luxid. Replace its empty `migration.up` and `migration.down` functions with this complete version:

```lua
local migration = {}

function migration.up(schema)
    schema:create_table("products", function(columns)
        columns:id()
        columns:string("name", 160)
        columns:text("description")
        columns:string("category", 80)
        columns:integer("price_cents")
        columns:integer("stock")
        columns:boolean("active"):default(true)
        columns:string("image_key", 255):nullable()
    end)
    schema:create_index("products", { "category", "id" }, { name = "products_category_id_idx" })
end

function migration.down(schema)
    schema:drop_index("products_category_id_idx", "products")
    schema:drop_table("products")
end

return migration
```

The callback `function(columns) ... end` describes columns while the schema builder creates the table. The last column uses two method calls: `nullable()` says an image is optional, and `default(true)` makes new products visible by default. The migration creates an index on category and ID, which helps category-filtered product listings. The `down` function drops the index before the table; MySQL needs the table name when dropping an index.

Create `src/models/products.lua` with the matching fields:

```lua
local Model = require("luxid.database.orm.model")
local field = Model.field

return Model.define("Product", {
    id = field.integer(),
    name = field.string(),
    description = field.string(),
    category = field.string(),
    price_cents = field.integer(),
    stock = field.integer(),
    active = field.boolean(),
    image_key = field.string():nullable(),
})
```

`Model.define` returns a model table, and the module returns that table to its caller. The schema and model have matching names: a database `integer` becomes `field.integer()`, and a database `boolean` becomes `field.boolean()`. `field.string():nullable()` says the model may have no image key.

The auth generator already mounted its routes. The app sets `app.migrations_dir = "src/migrations"`, so Luxid finds these new migrations there. Apply them after the files are ready:

```sh
luxid migrate
luxid routes
```

`luxid migrate` changes the configured local database. `luxid routes` prints the mounted HTTP routes. At this point, the auth routes should be present; the product routes arrive in the next step.

**Pause and predict:** Why is `role` not accepted from the account registration form?

<details>
<summary>Think it through, then open the answer</summary>

Because account creation will set the role on the server to `customer`. A browser must never be trusted to grant itself administrator access. The role is changed only by a trusted operator through a restricted database operation.

</details>

### Save a checkpoint

Only stage files you meant to change. `.env` contains local settings and must stay private; the SQLite database and uploaded files also should not be committed.

```sh
git status --short
git add src/application.lua src/controllers/auth.lua src/models src/migrations
git commit -m "step 1: scaffold ecommerce authentication and catalog schema"
```

The reference implementation records this checkpoint as `5b4345a`.

## 2. Register customers and browse products

Create `src/controllers/users.lua`. Controllers group related request handlers in a table. In this file, `Users.create` registers an account and `Users.me` returns the current account. We will also create an admin middleware that reloads the user's role from the database. Create `src/middleware/admin.lua`:

```lua
local User = require("src.models.auth")

return function(context)
    local user = User:find(context.user.id)
    if not user or user.role ~= "admin" then
        return { status = 403, body = { error = "Administrator access required" } }
    end
    context.user.name = user.name
    context.user.role = user.role
end
```

This module returns a function. That function is middleware because it takes `context` and either returns an HTTP response to stop the request or returns nothing so Luxid continues to the next handler. It reads the role from the database for every admin request; a client cannot edit a token or JSON body to become an admin.

```lua
local Router = require("luxid.http.router")
local auth = require("luxid.auth.auth")
local User = require("src.models.auth")

local Users = {}

function Users.create(context)
    local input = context:validate({
        name = { type = "string", required = true, max = 255 },
        email = { type = "string", required = true, max = 254 },
        password = { type = "string", required = true, max = 1024 },
    })
    local id = auth.provision(input.name, input.email, input.password)
    return context:json({ id = id, name = input.name, role = "customer" }, 201)
end

function Users.me(context)
    local user = User:find(context.user.id)
    if not user then return context:json({ error = "User not found" }, 404) end
    return context:json({ id = user.id, name = user.name, role = user.role })
end
```

The braces passed to `context:validate` are rules. `required = true` means the JSON request must include that field. `max` sets a length limit. Validation returns a new table called `input` containing only accepted values; it does not hand the raw request body to the model.

`auth.provision(...)` hashes the password and creates the user and credentials. We pass no role argument, so the request cannot pick its own permissions. The final `201` is the HTTP status for a resource that was created. In the route function, register `POST /users` and `GET /users/me` behind `auth.required` where needed, then return the `Users` table at the bottom of the file. Returning the table is important: `require(...)` returns the value at the end of the module.

Here is that route function. We will add a registration limiter in Step 5, after you've seen how rate limits work:

```lua
function Users.route()
    local routes = Router.new()
    routes:post("/users", Users.create)
    routes:get("/users/me", auth.required, Users.me)
    return routes
end

return Users
```

### Make public product browsing safe and pageable

The product listing uses Luxid's cursor pagination. Add this logic to `Products.index`:

```lua
local query = Product:where("active", true)
local category = context.query.category
if category then query = query:where("category", category) end
local page = query:paginate({ after = context.query.after, per_page = 20 })
local items = {}
for index, product in ipairs(page.data) do
    items[index] = present(product)
end
return context:json_page(page, items)
```

Read it one line at a time. `where("active", true)` asks for visible products. The `if` block adds a category filter only when the URL supplied one. `context.query.after` is the cursor from the previous response. `paginate` returns a table with `data` and `next_cursor`; `ipairs` visits the ordered rows one by one; `context:json_page` puts the selected response fields into the format Luxid clients expect. Pagination orders by ID and fetches at most 20 products, so the caller cannot request an enormous page.

The controller converts each model to a smaller public response with a helper such as `present(product)`. That helper chooses which fields leave the server. It intentionally does not return `image_key`, database internals, or admin-only values.

Admin writes use middleware in this order: `auth.required`, then the admin role check, then the action. Order matters. The first handler proves who the user is. The next reloads their role from the database and rejects customers with `403`. We will add the write rate limiter after both checks in Step 5.

Attach both controllers in `src/application.lua`:

```lua
app:mount("/", require("src.controllers.users").route())
app:mount("/products", require("src.controllers.products").route())
app:mount("/admin/products", require("src.controllers.products").admin_route())
```

Each route function returns a router. The mount prefix is prepended to its local paths. For example, `routes:get("/", Products.index)` mounted at `/products` becomes `GET /products`.

Run `luxid routes` and check that `GET /products`, `GET /products/:id`, `POST /admin/products`, and `PATCH /admin/products/:id` are listed. The complete handlers and validation rules are in [`src/controllers/products.lua`](https://github.com/jhayonline/e-commerce-api/blob/main/src/controllers/products.lua).

### Create the first administrator

Register a normal customer, then use `luxid repl` to promote a trusted local account by ID:

```lua
db.query("UPDATE users SET role = 'admin' WHERE id = $1", 1)
```

`$1` is a bound SQL parameter. The REPL sends the value separately from the SQL text, which avoids constructing a query by string concatenation. Replace `1` with the ID returned by registration. Do not add a public “make me admin” route.

### Commit this step

```sh
git add src/application.lua src/controllers src/middleware
git commit -m "step 2: add registration and paginated product catalog"
```

Reference checkpoint: `21ede49`.

## 3. Give each customer a private cart and wishlist

The cart and wishlist are database rows, not Lua variables. That means they still exist after the server restarts. Add `cart_items` and `wishlist_items` tables with `user_id` and `product_id` foreign keys. The cart also has a `quantity` integer.

The important constraint is a unique index on `(user_id, product_id)`. It means the database will not allow the same customer to have two cart rows for one product. The code checks for an existing row and increments its quantity; the index is the final guard if two requests arrive very close together.

Each model has an ID and the table's fields. For example, `CartItem` maps to `cart_items`; Luxid converts the uppercase `I` to `_i` and pluralizes the name. In `src/policies/cart_items.lua`, define the owner rule:

```lua
local function is_owner(user, item)
    return user.id == item.user_id
end

return { view = is_owner, edit = is_owner, delete = is_owner }
```

`is_owner` returns a boolean. Luxid policy checks require the rule to return exactly `true`; false or a missing rule becomes `403 Forbidden`. The file name matches the model file name, so Luxid registers these rules when it loads the app.

In `Cart.add`, validate `product_id` and an optional quantity. Find the product, reject missing or inactive products, and check stock. Then find an existing cart line for both the current user and product. If there is one, call `current:update({ quantity = current.quantity + quantity })`; if not, call `CartItem:create(...)`.

The query is chained like this:

```lua
CartItem:where("user_id", context.user.id)
    :where("product_id", product.id)
    :first()
```

Each call returns a query object so the next condition can be added. `first()` returns one matching model or `nil`. The `context.user.id` value came from bearer-token middleware, never from the request JSON.

For edit and delete routes, load the cart row by its URL ID and then call `context:authorize("edit", item)` or `context:authorize("delete", item)`. This is the critical ownership check: knowing another customer's row number must not grant access to it.

The wishlist follows the same pattern, but it only needs the user and product IDs. Register routes such as `GET /wishlist`, `POST /wishlist/:product_id`, and `DELETE /wishlist/items/:id`. Mount the two routers at `/cart` and `/wishlist`. The complete schemas, controllers, and policy files are in the [reference app](https://github.com/jhayonline/e-commerce-api/tree/main/src).

**Pause and predict:** If customer 14 requests `DELETE /cart/items/8`, what information must the controller check before deleting row 8?

<details>
<summary>Answer</summary>

It must load row 8 and pass that row to the `delete` policy. The policy compares the row's `user_id` with customer 14's authenticated ID. If they differ, Luxid rejects the request.

</details>

### Commit this step

```sh
git add src/application.lua src/controllers src/models src/migrations src/policies
git commit -m "step 3: add customer cart and wishlist flows"
```

Reference checkpoint: `f6e98bc`.

## 4. Turn a cart into an order

An order must remember what the customer agreed to buy, even if an admin later changes the product name or price. So `order_items` stores snapshots: product name, quantity, and unit price at checkout time. The order also stores its customer, status, and total.

Checkout is a transaction. A transaction groups database changes so they all succeed or all roll back. That matters here: we must not decrement stock for two products and then discover the third product is unavailable.

The core flow in `Orders.checkout` is:

1. Start `Database.transaction(function(execute) ... end)`.
2. Load the signed-in user's cart. If it is empty, return a `422` response.
3. Lock and load every product row. Check that each product is active and has enough stock. Calculate the total in cents.
4. Only after every check passes, create the order and order-item snapshots.
5. Decrease each product's stock and delete the cart lines.
6. Return the order. Luxid commits when the callback completes successfully.

The callback receives `execute`, a function for queries on the transaction's database connection. In PostgreSQL and MySQL the app selects each product `FOR UPDATE`; SQLite starts the transaction with a write lock. These locks stop two checkouts from both claiming the same last item.

Notice the two loops in the implementation. The first loop checks all products and builds a local `lines` table. It performs no writes. If any item fails, returning the error result commits no changes because nothing has been changed yet. The second loop writes only after validation succeeds. The framework also rolls the transaction back if a database operation raises an error.

The order item records `unit_price_cents = line.product.price_cents`. This is the price snapshot. It does not re-read the current product price when someone views old order history.

Add an `orders` model and an `order_items` model, their migration, and `src/policies/orders.lua`. The order policy uses the same owner comparison as the cart. `GET /orders/:id` must call `context:authorize("view", order)` before returning the order and its lines.

The customer dashboard can report counts by composing model queries:

```lua
Order:where("user_id", context.user.id):count()
CartItem:where("user_id", context.user.id):count()
WishlistItem:where("user_id", context.user.id):count()
```

The admin dashboard is different: it aggregates store-wide counts and placed order value. Protect it with both `auth.required` and the admin middleware. The customer dashboard must never return another user's orders or cart counts.

### Commit this step

```sh
git add src/application.lua src/controllers src/models src/migrations src/policies
git commit -m "step 4: add checkout order history and dashboards"
```

Reference checkpoint: `4881292`.

## 5. Protect writes, add rate limits, and upload images

Rate limiting is middleware too. Create one limiter once when Lua loads the controller, then pass it into the route. Do not create a new limiter inside the handler: a new instance would lose its in-memory counters on every request.

```lua
local RateLimit = require("luxid.http.middleware.rate_limit")

local checkout_limit = RateLimit.new({
    name = "checkout",
    limit = 10,
    window = 60,
    key = function(context) return context.user.id end,
})
```

`name` keeps this counter separate from other limits. `limit` is the allowed request count and `window` is seconds. The `key` function groups requests by authenticated user ID. With no key function, the limiter uses the client's IP address. A request over the limit receives `429` and a `Retry-After` header.

Put the limiter after `auth.required` when the key needs `context.user.id`. Luxid's generated sign-in controller already rate limits password attempts. Add one limiter for registration, product writes, cart/wishlist writes, and checkout. For example, create the registration limiter once near the top of `users.lua`:

```lua
local registration_limit = RateLimit.new({ name = "registration", limit = 5, window = 300 })
```

Because registration happens before sign-in, this limiter has no `key` function and groups attempts by client IP. Add it to the route as `routes:post("/users", registration_limit, Users.create)`. For a signed-in route, set `key = function(context) return context.user.id end` and put `auth.required` before the limiter. Add product's `write_limit` after `auth.required` and `admin`; add cart and wishlist limits after `auth.required`; and add `checkout_limit` after `auth.required` on `POST /orders/checkout`.

### Upload a product image safely

`context:upload("image", { max_bytes = ... })` reads one file from a `multipart/form-data` request. It returns bytes and metadata. Treat the original filename and media type as claims from the client, not facts.

The product upload handler accepts PNG, JPEG, or WebP, checks the file signature as well as the declared media type, and caps the file at 5 MiB. It invents a server-side storage key such as `products/12/cover.png`. That way a filename like `../../config.lua` can never select where the server writes.

```lua
local file = context:upload("image", { max_bytes = 5 * 1024 * 1024 })
local extension = image_type(file) -- returns a known extension only when the bytes match
if not extension then
    return context:json({ error = "Upload a valid PNG, JPEG, or WebP image" }, 415)
end
local key = "products/" .. product.id .. "/cover." .. extension
local ok = Storage.disk():put(key, file.data)
```

`..` joins strings in Lua. `Storage.disk():put(...)` writes to Luxid's private local disk. We save the key in `products.image_key`; we do not store the image bytes in the products table. A public `GET /products/:id/image` route reads that key and returns the bytes as a download. The actual file remains outside the public web directory.

For a custom Nginx config, remember that shared rate limits need `lua_shared_dict luxid_rate_limits 2m;` in the `http` block. See Luxid's [middleware guide](/docs/middleware) and [storage guide](/docs/storage) for the operational details.

### Commit this step

```sh
git add src/application.lua src/controllers src/migrations
git commit -m "step 5: add protected product image uploads and limits"
```

Reference checkpoint: `0702ef0`.

## 6. Write the API README and run the finished app

Documentation is part of the feature. The app's `README.md` now explains setup, admin provisioning, all routes, request examples, checkout behavior, uploads, authorization, rate limits, and the project layout. When you add a route, update that table too. A route that exists only in Lua is difficult for another developer to discover.

Apply migrations and start the server:

```sh
luxid migrate
luxid routes
luxid dev
```

Create an account with `POST /users`, sign in with `POST /tokens`, then set the token in your shell:

```sh
export COMMERCE_TOKEN='PASTE_TOKEN_HERE'
curl -i http://127.0.0.1:8080/products
curl -i http://127.0.0.1:8080/dashboard \
  -H "Authorization: Bearer $COMMERCE_TOKEN"
```

Promote a local account through `luxid repl`, create a product through `/admin/products`, add it to the cart, then call `/orders/checkout`. For an uploaded image, use `curl -F 'image=@./cover.png'` with the admin token.

Try changing one thing at a time. For example, lower the stock, add a second product to the cart, and see what checkout does when one item is unavailable. Read the handler and predict the response before sending the request. That is how you learn the transaction, not just copy it.

### Commit the documentation

```sh
git add README.md .env.example
git commit -m "step 6: document the ecommerce API and local setup"
```

Reference checkpoint: `537b4f6`.

## 7. Turn bad registration input into a helpful response

Before we finish, inspect the path from the internet to `auth.provision`. A user controls every value in the JSON body. Validation already checks that the fields are strings and within their character limits, but the auth helper also checks email syntax and password byte length. If that helper receives invalid input, it raises an error. We should reject bad input before calling it so the client receives a useful `422` instead of a server error.

In `src/controllers/users.lua`, require the database module near the other `require` lines:

```lua
local Database = require("luxid.database.database")
```

Then, after `context:validate(...)` and before `auth.provision(...)`, normalize and check the email, enforce the byte limit, and check for an existing account:

```lua
local email = input.email:match("^%s*(.-)%s*$"):lower()
if #email > 254 or not email:match("^[^%s@%c]+@[^%s@%c]+$") then
    return context:json({ error = "Enter a valid email address" }, 422)
end
if #input.password > 1024 then
    return context:json({ error = "Password is too long" }, 422)
end
if Database.query("SELECT 1 FROM luxid_credentials WHERE email = $1", email)[1] then
    return context:json({ error = "An account with that email already exists" }, 409)
end
local id = auth.provision(input.name, email, input.password)
```

There are a few new Lua details here. `:match(...)` returns the text captured by the parentheses in the pattern; the pattern trims spaces around the address. `:lower()` returns a lowercase copy, so `ADA@example.test` and `ada@example.test` use the same login address. `#email` means the byte length of a string. The `or` keyword means either invalid condition is enough to reject the value.

In the SQL query, `$1` is a placeholder and `email` is supplied separately. `[1]` means “the first row returned,” or `nil` if no row matched. We return `409 Conflict` when an account already uses that address. The unique database constraint remains the final protection if two identical registration requests race each other.

### Commit the hardening

```sh
git add src/controllers/users.lua
git commit -m "step 7: validate account registration inputs"
```

Reference checkpoint: `bb02c19`.

## The docs are your friend

When a framework call is unfamiliar, the docs are your friend. Look it up before guessing:

```sh
luxid agent docs
```

Start with the routing guide for route composition, models for `where`, `count`, and `paginate`, migrations for schema-builder calls, authentication for bearer tokens and policies, middleware for rate limits, and storage for uploads. The [API README](https://github.com/jhayonline/e-commerce-api/blob/main/README.md) describes this app's behavior; Luxid's docs describe what the framework methods do. They answer different questions, and you will use both while maintaining the project.

## What this demo intentionally does not do

- It does not charge a payment method. Add a payment provider, signed webhook handling, idempotency, and reconciliation before taking real orders.
- It does not provide a browser storefront or admin UI. The dashboards here are JSON summaries for a frontend to consume.
- It does not implement shipping, tax, refunds, coupons, or inventory reservations that expire.
- It stores uploads on local disk. A multi-server deployment should use shared object storage and backups.

These limits are useful design boundaries: the API demonstrates Luxid's core pieces without pretending that a tutorial store is a complete commerce operation.
