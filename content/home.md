```sh
luxid new notebook
cd notebook
luxid gen controller notes
luxid migrate
luxid dev
```

In a second terminal

```sh
$ curl http://127.0.0.1:8080/notes
[]
```
