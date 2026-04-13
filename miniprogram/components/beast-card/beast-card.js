Component({
  properties: {
    beast: { type: Object, value: {} },
  },
  methods: {
    onTap() {
      const id = this.data.beast && this.data.beast.id;
      if (id) {
        this.triggerEvent("select", { id });
      }
    },
  },
});
