# Responses

`text`, `html` and `json` answer 200 with a body, `empty(204)` only a status, `redirect(to)`
303, and `fail(404, "message")` an error as `{"error": "message"}`. `with_status(201)` and
`with_header(name, value)` change one.

`html` takes the text as it is. Put `escape_html(name)` around every value that a visitor could
have written, or they can add scripts to your page.
