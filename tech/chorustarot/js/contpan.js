{
  "rules": {
    ".read": false,
    ".write": false,
    "pair": {
      ".read": "auth != null && auth.uid === 'EMN60x4N43hXv8OQG93RY7fzJlj2' && auth.token.firebase.sign_in_provider === 'password'",
      ".write": "auth != null && auth.uid === 'EMN60x4N43hXv8OQG93RY7fzJlj2' && auth.token.firebase.sign_in_provider === 'password'",
      ".validate": "newData.val().matches(/^[a-f0-9-]{36}$/)"
    },
    "live": {
      "$key": {
        ".read": "(auth != null && auth.uid === 'EMN60x4N43hXv8OQG93RY7fzJlj2' && auth.token.firebase.sign_in_provider === 'password') || (auth != null && root.child('pair').val() === $key && root.child('live').child($key).child('member').val() === auth.uid)",
        "member": {
          ".write": "auth != null && auth.token.firebase.sign_in_provider === 'anonymous' && root.child('pair').val() === $key && (!data.exists() || data.val() === auth.uid) && newData.val() === auth.uid"
        },
        "pulse": {
          ".write": "auth != null && root.child('pair').val() === $key && root.child('live').child($key).child('member').val() === auth.uid && newData.exists()",
          ".validate": "newData.hasChildren(['epoch', 'at'])",
          "epoch": {
            ".validate": "newData.val().matches(/^[a-f0-9-]{36}$/)"
          },
          "at": {
            ".validate": "newData.isNumber() && newData.val() >= now - 5000 && newData.val() <= now + 1000"
          },
          "$other": {
            ".validate": false
          }
        },
        "command": {
          ".write": "auth != null && auth.uid === 'EMN60x4N43hXv8OQG93RY7fzJlj2' && auth.token.firebase.sign_in_provider === 'password' && root.child('pair').val() === $key && newData.exists() && newData.child('id').val() !== data.child('id').val() && newData.child('epoch').val() === data.parent().child('pulse').child('epoch').val() && data.parent().child('pulse').child('at').val() > now - 12000 && (newData.child('type').val() === 'reset' || !data.exists() || data.child('at').val() < now - 9000 || data.parent().child('ack').child('id').val() === data.child('id').val() || data.child('epoch').val() !== data.parent().child('pulse').child('epoch').val()) && root.child('connections').child(newData.child('lease').val()).val() === true",
          ".validate": "newData.hasChildren(['id', 'epoch', 'at', 'type'])",
          "id": {
            ".validate": "newData.val().matches(/^[a-f0-9-]{36}$/)"
          },
          "epoch": {
            ".validate": "newData.val().matches(/^[a-f0-9-]{36}$/)"
          },
          "at": {
            ".validate": "newData.isNumber() && newData.val() >= now - 5000 && newData.val() <= now + 1000"
          },
          "type": {
            ".validate": "newData.val() === 'reset' || newData.val() === 'go'"
          },
          "$other": {
            ".validate": false
          },
          "lease": {
            ".validate": "newData.val().matches(/^[a-f0-9-]{36}$/)"
          }
        },
        "ack": {
          ".write": "auth != null && root.child('pair').val() === $key && root.child('live').child($key).child('member').val() === auth.uid && newData.exists() && newData.child('id').val() === data.parent().child('command').child('id').val() && data.parent().child('command').child('epoch').val() === data.parent().child('pulse').child('epoch').val() && data.child('id').val() !== newData.child('id').val()",
          ".validate": "newData.hasChildren(['id', 'at'])",
          "id": {
            ".validate": "newData.val().matches(/^[a-f0-9-]{36}$/)"
          },
          "at": {
            ".validate": "newData.isNumber() && newData.val() >= now - 5000 && newData.val() <= now + 1000"
          },
          "$other": {
            ".validate": false
          }
        }
      }
    },
    "connections": {
      "$lease": {
        ".write": "auth != null && auth.uid === 'EMN60x4N43hXv8OQG93RY7fzJlj2' && auth.token.firebase.sign_in_provider === 'password'",
        ".validate": "newData.val() === true"
      }
    }
  }
}